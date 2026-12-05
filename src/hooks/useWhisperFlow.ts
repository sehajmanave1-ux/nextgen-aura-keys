import { useCallback, useEffect, useRef, useState } from 'react';
import { WhisperFlowMode } from '../types/keyboard';

export type WhisperFlowStatus = 'idle' | 'listening' | 'transcribing' | 'error';

interface UseWhisperFlowOptions {
  mode: WhisperFlowMode;
  contextText: string;
  onTranscript: (formattedText: string, rawText: string) => void;
}

function pickRecorderMimeType(): string | undefined {
  if (typeof MediaRecorder === 'undefined') return undefined;
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
  ];
  return candidates.find((type) => MediaRecorder.isTypeSupported(type));
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      resolve(base64);
    };
    reader.onerror = () => reject(new Error('Failed to encode audio recording.'));
    reader.readAsDataURL(blob);
  });
}

export function useWhisperFlow({
  mode,
  contextText,
  onTranscript,
}: UseWhisperFlowOptions) {
  const [status, setStatus] = useState<WhisperFlowStatus>('idle');
  const [audioLevel, setAudioLevel] = useState<number>(0);
  const [spectrum, setSpectrum] = useState<number[]>([0, 0, 0, 0, 0]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [lastRawText, setLastRawText] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const rafRef = useRef<number | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const smoothedLevelRef = useRef<number>(0);
  const modeRef = useRef<WhisperFlowMode>(mode);
  const contextRef = useRef<string>(contextText);
  const onTranscriptRef = useRef(onTranscript);

  modeRef.current = mode;
  contextRef.current = contextText;
  onTranscriptRef.current = onTranscript;

  const cleanupAudioPipeline = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => undefined);
      audioContextRef.current = null;
    }
    analyserRef.current = null;
    smoothedLevelRef.current = 0;
    setAudioLevel(0);
    setSpectrum([0, 0, 0, 0, 0]);
  }, []);

  useEffect(() => {
    return () => {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          // Ignore stop errors on unmount
        }
      }
      cleanupAudioPipeline();
    };
  }, [cleanupAudioPipeline]);

  const startListening = useCallback(async () => {
    setErrorMessage(null);

    // If running inside Android InputMethodService with native Nād speech engine
    if (typeof window !== 'undefined' && window.AndroidKeyboard?.startNadListening) {
      window.onNadSpeechResult = (text: string, isFinal: boolean) => {
        setLastRawText(text);
        if (isFinal) {
          onTranscriptRef.current(text, text);
          setStatus('idle');
          setAudioLevel(0);
          setSpectrum([0, 0, 0, 0, 0]);
        }
      };
      window.onNadSpeechLevel = (lvl: number) => {
        const clamped = Math.min(1, Math.max(0, lvl));
        setAudioLevel(clamped);
        setSpectrum([
          clamped * 0.5,
          clamped * 0.8,
          clamped,
          clamped * 0.85,
          clamped * 0.6,
        ]);
      };
      window.onNadSpeechError = (err: string) => {
        setStatus('error');
        setErrorMessage(err || 'On-device speech recognition error.');
        setAudioLevel(0);
        setSpectrum([0, 0, 0, 0, 0]);
      };

      try {
        window.AndroidKeyboard.startNadListening();
        setStatus('listening');
        return;
      } catch (err) {
        setStatus('error');
        setErrorMessage(err instanceof Error ? err.message : 'Could not start Android speech engine.');
        return;
      }
    }

    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setStatus('error');
      setErrorMessage('Microphone recording is not supported in this browser.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      mediaStreamRef.current = stream;

      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      audioContextRef.current = ctx;

      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.72;
      source.connect(analyser);
      analyserRef.current = analyser;

      const freqBins = new Uint8Array(analyser.frequencyBinCount);
      const timeBins = new Uint8Array(analyser.fftSize);

      const sampleAudio = () => {
        const activeAnalyser = analyserRef.current;
        if (!activeAnalyser) return;

        activeAnalyser.getByteFrequencyData(freqBins);
        activeAnalyser.getByteTimeDomainData(timeBins);

        // RMS amplitude from time domain for ultra-responsive voice reaction
        let sumSq = 0;
        for (let i = 0; i < timeBins.length; i++) {
          const centered = (timeBins[i] - 128) / 128;
          sumSq += centered * centered;
        }
        const rms = Math.sqrt(sumSq / timeBins.length);
        const targetLevel = Math.min(1, Math.pow(rms * 5.2, 0.75));
        smoothedLevelRef.current = smoothedLevelRef.current * 0.58 + targetLevel * 0.42;
        setAudioLevel(smoothedLevelRef.current);

        // 5 speech frequency bands (low-mid through clarity highs)
        const bandRanges = [
          [1, 4],
          [4, 9],
          [9, 16],
          [16, 26],
          [26, 42],
        ];
        const nextSpectrum = bandRanges.map(([start, end]) => {
          let total = 0;
          for (let i = start; i < end && i < freqBins.length; i++) {
            total += freqBins[i];
          }
          const avg = total / Math.max(1, end - start) / 255;
          return Math.min(1, Math.pow(avg * 1.65, 0.85));
        });
        setSpectrum(nextSpectrum);

        rafRef.current = requestAnimationFrame(sampleAudio);
      };

      rafRef.current = requestAnimationFrame(sampleAudio);

      const chosenMime = pickRecorderMimeType();
      const recorder = chosenMime
        ? new MediaRecorder(stream, { mimeType: chosenMime })
        : new MediaRecorder(stream);

      chunksRef.current = [];
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = async () => {
        const mimeType = recorder.mimeType || chosenMime || 'audio/webm';
        const audioBlob = new Blob(chunksRef.current, { type: mimeType });
        chunksRef.current = [];
        cleanupAudioPipeline();

        if (audioBlob.size < 400) {
          setStatus('error');
          setErrorMessage('Recording too short—hold or tap and speak clearly.');
          return;
        }

        setStatus('transcribing');

        try {
          const audioBase64 = await blobToBase64(audioBlob);
          const response = await fetch('/api/whisperflow/transcribe', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              audioBase64,
              mimeType,
              contextText: contextRef.current,
              mode: modeRef.current,
            }),
          });

          const payload = (await response.json().catch(() => ({}))) as {
            text?: string;
            rawText?: string;
            error?: string;
          };

          if (!response.ok) {
            throw new Error(payload.error || 'Nād transcription failed.');
          }

          const finalText = (payload.text ?? '').trim();
          if (!finalText) {
            setStatus('error');
            setErrorMessage('No speech detected. Try speaking closer to your microphone.');
            return;
          }

          setLastRawText(payload.rawText ?? finalText);
          onTranscriptRef.current(finalText, payload.rawText ?? finalText);
          setStatus('idle');
        } catch (err) {
          setStatus('error');
          setErrorMessage(
            err instanceof Error ? err.message : 'Nād could not process audio.'
          );
        }
      };

      recorder.start(220);
      setStatus('listening');
    } catch (err) {
      cleanupAudioPipeline();
      setStatus('error');
      const isDenied =
        err instanceof DOMException &&
        (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError');
      setErrorMessage(
        isDenied
          ? 'Microphone permission denied. Allow mic access to use Nād voice AI.'
          : 'Could not access microphone.'
      );
    }
  }, [cleanupAudioPipeline]);

  const stopListening = useCallback(() => {
    if (typeof window !== 'undefined' && window.AndroidKeyboard?.stopNadListening) {
      try {
        window.AndroidKeyboard.stopNadListening();
      } catch {
        // Ignore native stop errors
      }
      setStatus('idle');
      return;
    }

    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      recorder.stop();
    } else {
      cleanupAudioPipeline();
      setStatus('idle');
    }
  }, [cleanupAudioPipeline]);

  const toggleListening = useCallback(() => {
    if (status === 'listening') {
      stopListening();
    } else if (status === 'idle' || status === 'error') {
      void startListening();
    }
  }, [startListening, status, stopListening]);

  const dismissError = useCallback(() => {
    setErrorMessage(null);
    if (status === 'error') setStatus('idle');
  }, [status]);

  return {
    status,
    audioLevel,
    spectrum,
    errorMessage,
    lastRawText,
    toggleListening,
    stopListening,
    dismissError,
  };
}
