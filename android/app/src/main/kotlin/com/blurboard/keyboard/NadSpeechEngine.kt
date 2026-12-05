package com.blurboard.keyboard

import android.content.Context
import android.content.Intent
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import android.util.Log
import android.webkit.WebView

class NadSpeechEngine(
    private val context: Context,
    private val webViewProvider: () -> WebView?,
    private val onTranscriptFinal: (String) -> Unit
) : RecognitionListener {

    private val mainHandler = Handler(Looper.getMainLooper())
    private var speechRecognizer: SpeechRecognizer? = null
    private var isListening = false

    companion object {
        private const val TAG = "NadSpeechEngine"
    }

    fun startListening() {
        mainHandler.post {
            try {
                if (!SpeechRecognizer.isRecognitionAvailable(context)) {
                    notifyError("Speech recognition is not available on this device.")
                    return@post
                }

                stopListening()

                speechRecognizer = SpeechRecognizer.createSpeechRecognizer(context).apply {
                    setRecognitionListener(this@NadSpeechEngine)
                }

                val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
                    putExtra(
                        RecognizerIntent.EXTRA_LANGUAGE_MODEL,
                        RecognizerIntent.LANGUAGE_MODEL_FREE_FORM
                    )
                    putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true)
                    putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1)
                    // Request local on-device transcription without external server
                    putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE, true)
                }

                speechRecognizer?.startListening(intent)
                isListening = true
                Log.d(TAG, "Nād local on-device speech recognition started")
            } catch (e: Exception) {
                Log.e(TAG, "Failed to start speech recognition", e)
                notifyError(e.message ?: "Failed to start speech recognition")
            }
        }
    }

    fun stopListening() {
        mainHandler.post {
            try {
                if (isListening) {
                    speechRecognizer?.stopListening()
                }
                speechRecognizer?.destroy()
                speechRecognizer = null
                isListening = false
            } catch (e: Exception) {
                Log.e(TAG, "Error stopping speech recognition", e)
            }
        }
    }

    override fun onReadyForSpeech(params: Bundle?) {
        Log.d(TAG, "onReadyForSpeech")
    }

    override fun onBeginningOfSpeech() {
        Log.d(TAG, "onBeginningOfSpeech")
    }

    override fun onRmsChanged(rmsdB: Float) {
        // Map rmsdB (-2 to 10 dB) to normalized 0.0 .. 1.0 level
        val normalized = ((rmsdB + 2.0f) / 12.0f).coerceIn(0.0f, 1.0f)
        mainHandler.post {
            evaluateJs("window.onNadSpeechLevel && window.onNadSpeechLevel($normalized);")
        }
    }

    override fun onBufferReceived(buffer: ByteArray?) {}

    override fun onEndOfSpeech() {
        Log.d(TAG, "onEndOfSpeech")
    }

    override fun onError(error: Int) {
        val message = when (error) {
            SpeechRecognizer.ERROR_AUDIO -> "Audio recording error"
            SpeechRecognizer.ERROR_CLIENT -> "Client speech error"
            SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS -> "Record audio permission required"
            SpeechRecognizer.ERROR_NETWORK -> "Network unavailable for voice model"
            SpeechRecognizer.ERROR_NETWORK_TIMEOUT -> "Network timeout"
            SpeechRecognizer.ERROR_NO_MATCH -> "No speech recognized"
            SpeechRecognizer.ERROR_RECOGNIZER_BUSY -> "Speech recognizer busy"
            SpeechRecognizer.ERROR_SERVER -> "Speech server error"
            SpeechRecognizer.ERROR_SPEECH_TIMEOUT -> "No speech detected"
            else -> "Speech recognition error ($error)"
        }
        Log.w(TAG, "Speech recognition error: $message")
        notifyError(message)
        isListening = false
    }

    override fun onResults(results: Bundle?) {
        val matches = results?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
        val text = matches?.firstOrNull()?.trim() ?: ""
        Log.d(TAG, "Final Nād speech transcript: $text")

        mainHandler.post {
            if (text.isNotEmpty()) {
                val escaped = escapeJsString(text)
                evaluateJs("window.onNadSpeechResult && window.onNadSpeechResult('$escaped', true);")
                onTranscriptFinal(text)
            }
            isListening = false
        }
    }

    override fun onPartialResults(partialResults: Bundle?) {
        val matches = partialResults?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
        val text = matches?.firstOrNull()?.trim() ?: ""
        if (text.isNotEmpty()) {
            mainHandler.post {
                val escaped = escapeJsString(text)
                evaluateJs("window.onNadSpeechResult && window.onNadSpeechResult('$escaped', false);")
            }
        }
    }

    override fun onEvent(eventType: Int, params: Bundle?) {}

    private fun notifyError(message: String) {
        mainHandler.post {
            val escaped = escapeJsString(message)
            evaluateJs("window.onNadSpeechError && window.onNadSpeechError('$escaped');")
        }
    }

    private fun evaluateJs(script: String) {
        webViewProvider()?.evaluateJavascript(script, null)
    }

    private fun escapeJsString(input: String): String {
        return input.replace("\\", "\\\\")
            .replace("'", "\\'")
            .replace("\n", "\\n")
            .replace("\r", "")
    }
}
