import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  ArrowBigUp,
  ArrowBigUpDash,
  ChevronDown,
  Clipboard,
  CornerDownLeft,
  Delete,
  Droplets,
  LayoutGrid,
  Loader2,
  Maximize2,
  Mic,
  Minimize2,
  Settings,
  Smile,
  Sparkles,
  X,
} from 'lucide-react';
import {
  ALPHA_ROWS,
  KeyDefinition,
  NUMBER_ROW,
  SYMBOLS1_ROWS,
  SYMBOLS2_ROWS,
  TINT_PRESETS,
  WAVE_AURA_PRESETS,
  WAVE_CURVE_PRESETS,
} from '../data/presets';
import { useWhisperFlow } from '../hooks/useWhisperFlow';
import {
  ActiveKeyboardPanel,
  ClipboardItem,
  KeyboardHeightOption,
  KeyboardLayer,
  KeyboardSettings,
  ShiftState,
  WhisperFlowMode,
} from '../types/keyboard';
import { PredictionResult } from '../utils/predictionEngine';
import { playKeySound, triggerHaptic } from '../utils/soundHaptics';
import { ClipboardPanel } from './ClipboardPanel';
import { EmojiPanel } from './EmojiPanel';
import { InPhoneSettingsSheet } from './InPhoneSettingsSheet';

function hexToRgbString(hex: string, fallback: string): string {
  const cleaned = hex.replace('#', '').trim();
  if (!/^[0-9a-fA-F]{6}$/.test(cleaned)) return fallback;
  const r = parseInt(cleaned.slice(0, 2), 16);
  const g = parseInt(cleaned.slice(2, 4), 16);
  const b = parseInt(cleaned.slice(4, 6), 16);
  return `${r}, ${g}, ${b}`;
}

interface BlurKeyboardProps {
  settings: KeyboardSettings;
  isDark: boolean;
  activePanel: ActiveKeyboardPanel;
  onChangePanel: (panel: ActiveKeyboardPanel) => void;
  shiftState: ShiftState;
  onChangeShift: (next: ShiftState) => void;
  layer: KeyboardLayer;
  onChangeLayer: (next: KeyboardLayer) => void;
  predictions: PredictionResult;
  draftText: string;
  recentEmojis: string[];
  clipboardItems: ClipboardItem[];
  onInsertText: (text: string) => void;
  onCommitSpace: () => void;
  onBackspace: () => void;
  onDeleteWord: () => void;
  onMoveCursor: (delta: number) => void;
  onApplySuggestion: (word: string) => void;
  onSubmit: () => void;
  onToggleCollapse: () => void;
  onUpdateSettings: (patch: Partial<KeyboardSettings>) => void;
  onResetDefaults: () => void;
  onTogglePinClip: (id: string) => void;
  onDeleteClip: (id: string) => void;
  onSaveDraftToClip: () => void;
  onRecordEmoji: (emoji: string) => void;
}

const ROW_HEIGHT_MAP: Record<KeyboardHeightOption, number> = {
  short: 37,
  'mid-short': 41,
  normal: 45,
  'mid-tall': 49,
  tall: 53,
};

export const BlurKeyboard: React.FC<BlurKeyboardProps> = React.memo(({
  settings,
  isDark,
  activePanel,
  onChangePanel,
  shiftState,
  onChangeShift,
  layer,
  onChangeLayer,
  predictions,
  draftText,
  recentEmojis,
  clipboardItems,
  onInsertText,
  onCommitSpace,
  onBackspace,
  onDeleteWord,
  onMoveCursor,
  onApplySuggestion,
  onSubmit,
  onToggleCollapse,
  onUpdateSettings,
  onResetDefaults,
  onTogglePinClip,
  onDeleteClip,
  onSaveDraftToClip,
  onRecordEmoji,
}) => {
  const [toolsExpanded, setToolsExpanded] = useState(true);
  const [pressedKeyCode, setPressedKeyCode] = useState<string | null>(null);
  const [longPressMenu, setLongPressMenu] = useState<{
    code: string;
    alts: string[];
  } | null>(null);
  const [keyRipple, setKeyRipple] = useState<{
    code: string;
    row: number;
    colPos: number;
    id: number;
    parity: number;
  } | null>(null);
  const [capsWave, setCapsWave] = useState<{ id: number; dir: 'up' | 'down' }>({
    id: 0,
    dir: 'up',
  });

  const whisperFlow = useWhisperFlow({
    mode: settings.whisperflowMode ?? 'clean',
    contextText: draftText,
    onTranscript: (formattedText) => {
      handleFeedback('enter');
      const needsLeadingSpace = draftText.length > 0 && !/\s$/.test(draftText);
      onInsertText(`${needsLeadingSpace ? ' ' : ''}${formattedText} `);
    },
  });

  const longPressTimerRef = useRef<number | null>(null);
  const backspaceTimerRef = useRef<number | null>(null);
  const backspaceIntervalRef = useRef<number | null>(null);
  const lastShiftTapRef = useRef<number>(0);

  // Spacebar cursor scrubbing refs
  const spaceDragStartX = useRef<number | null>(null);
  const spaceDragAccum = useRef<number>(0);
  const spaceDidScrub = useRef<boolean>(false);

  // Backspace word swipe refs
  const bsDragStartX = useRef<number | null>(null);
  const bsDidSwipeDelete = useRef<boolean>(false);

  useEffect(() => {
    return () => {
      if (longPressTimerRef.current) window.clearTimeout(longPressTimerRef.current);
      if (backspaceTimerRef.current) window.clearTimeout(backspaceTimerRef.current);
      if (backspaceIntervalRef.current) window.clearInterval(backspaceIntervalRef.current);
    };
  }, []);

  const tintPreset = useMemo(
    () => TINT_PRESETS.find((t) => t.id === settings.tintPreset) ?? TINT_PRESETS[0],
    [settings.tintPreset]
  );

  const surfaceRgb = isDark ? tintPreset.darkSurfaceRgb : tintPreset.lightSurfaceRgb;
  const baseKeyRgb = isDark ? tintPreset.darkKeyRgb : tintPreset.lightKeyRgb;
  const baseModifierRgb = isDark ? tintPreset.darkModifierRgb : tintPreset.lightModifierRgb;
  const keyRgb = settings.useCustomKeyColors
    ? hexToRgbString(settings.customKeyHex, baseKeyRgb)
    : baseKeyRgb;
  const modifierRgb = settings.useCustomKeyColors
    ? hexToRgbString(settings.customModifierHex, baseModifierRgb)
    : baseModifierRgb;
  const activeAccentHex = settings.useCustomKeyColors
    ? settings.customAccentHex
    : tintPreset.accentHex;

  const glassMaskStyle = useMemo<React.CSSProperties>(
    () => ({
      maskImage:
        'linear-gradient(to bottom, transparent 0%, rgba(0, 0, 0, 0.03) 14px, rgba(0, 0, 0, 0.14) 30px, rgba(0, 0, 0, 0.36) 46px, rgba(0, 0, 0, 0.66) 62px, rgba(0, 0, 0, 0.90) 76px, black 92px, black 100%)',
      WebkitMaskImage:
        'linear-gradient(to bottom, transparent 0%, rgba(0, 0, 0, 0.03) 14px, rgba(0, 0, 0, 0.14) 30px, rgba(0, 0, 0, 0.36) 46px, rgba(0, 0, 0, 0.66) 62px, rgba(0, 0, 0, 0.90) 76px, black 92px, black 100%)',
    }),
    []
  );

  const auraPreset = useMemo(
    () => WAVE_AURA_PRESETS.find((a) => a.id === settings.waveAuraColor) ?? WAVE_AURA_PRESETS[0],
    [settings.waveAuraColor]
  );

  const curvePreset = useMemo(
    () => WAVE_CURVE_PRESETS.find((c) => c.id === settings.waveCurve) ?? WAVE_CURVE_PRESETS[0],
    [settings.waveCurve]
  );

  const waveCssVars = useMemo(
    () =>
      ({
        '--wave-duration': `${settings.waveSpeedMs}ms`,
        '--wave-key-duration': `${Math.round(settings.waveSpeedMs * 0.64)}ms`,
        '--wave-ease': curvePreset.cubicBezier,
        '--wave-key-blur': `${(settings.waveBlurIntensity * 0.095).toFixed(2)}px`,
        '--press-blur': `${Math.max(1.2, settings.waveBlurIntensity * 0.13).toFixed(2)}px`,
        '--neighbor-blur': `${Math.max(0.8, settings.waveBlurIntensity * 0.1).toFixed(2)}px`,
        '--press-color-blur': `${Math.max(6, Math.round(settings.waveBlurIntensity * 0.56))}px`,
      }) as React.CSSProperties,
    [settings.waveSpeedMs, settings.waveBlurIntensity, curvePreset.cubicBezier]
  );

  const containerStyle = useMemo<React.CSSProperties>(
    () =>
      settings.blurEnabled
        ? {
            backgroundColor: `rgba(${surfaceRgb}, ${settings.tintOpacity})`,
            backdropFilter: `blur(${settings.blurRadius}px) saturate(${settings.blurSaturation}%)`,
            WebkitBackdropFilter: `blur(${settings.blurRadius}px) saturate(${settings.blurSaturation}%)`,
            ...glassMaskStyle,
          }
        : {
            backgroundColor: `rgba(${surfaceRgb}, 0.97)`,
            ...glassMaskStyle,
          },
    [
      settings.blurEnabled,
      surfaceRgb,
      settings.tintOpacity,
      settings.blurRadius,
      settings.blurSaturation,
      glassMaskStyle,
    ]
  );

  const alphaHeight = settings.alphaKeyHeightPx ?? ROW_HEIGHT_MAP[settings.keyboardHeight];
  const bottomHeight = settings.bottomRowHeightPx ?? alphaHeight;
  const alphaGap = settings.alphaKeyGapPx ?? 4;
  const bottomGap = settings.bottomRowGapPx ?? 5;
  const keyRadius = settings.keyCornerRadiusPx ?? 8;
  const keycapShape = settings.keycapShape ?? 'rounded';
  const resolvedRadiusCss =
    keycapShape === 'pill'
      ? '9999px'
      : keycapShape === 'flat'
      ? '0px'
      : keycapShape === 'squircle'
      ? `${Math.max(11, Math.round(keyRadius * 1.45))}px`
      : keycapShape === 'chamfer'
      ? '2px'
      : `${keyRadius}px`;
  const keyScale = settings.keycapScale ?? 1.0;
  const keyDepthPx = settings.keycapDepthPx ?? 2;
  const keyBlurPx = settings.keycapBlurPx ?? 8;
  const keySatPct = settings.keycapSaturation ?? 160;
  const keyGradientAngle = settings.keycapGradientAngle ?? 135;
  const borderWidthPx = settings.keyBorderWidthPx ?? 1;
  const borderOpacity = settings.keyBorderOpacity ?? 0.34;
  const keyFontScale = settings.keyFontScale ?? 1.0;
  const keyFontWeightClass =
    settings.keyFontWeight === 'light'
      ? 'font-normal'
      : settings.keyFontWeight === 'bold'
      ? 'font-bold'
      : 'font-medium';
  const auraStrength = (settings.keycapAuraIntensity ?? 68) / 100;

  const standardRowCount = layer === 'alpha' && settings.showNumberRow ? 4 : 3;
  const panelBodyHeight =
    standardRowCount * alphaHeight + bottomHeight + standardRowCount * alphaGap + 18;

  const rows = useMemo(() => {
    if (layer === 'symbols1') return SYMBOLS1_ROWS;
    if (layer === 'symbols2') return SYMBOLS2_ROWS;
    if (settings.showNumberRow) {
      return [NUMBER_ROW, ...ALPHA_ROWS];
    }
    return ALPHA_ROWS;
  }, [layer, settings.showNumberRow]);

  const handleFeedback = useCallback(
    (kind: 'char' | 'space' | 'delete' | 'enter' | 'modifier' = 'char') => {
      playKeySound(settings.soundOnKeypress, settings.soundVolume, kind);
      triggerHaptic(settings.hapticFeedback, kind === 'enter' ? 14 : 9);
    },
    [settings.soundOnKeypress, settings.soundVolume, settings.hapticFeedback]
  );

  const clearLongPress = useCallback(() => {
    if (longPressTimerRef.current) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  }, []);

  const clearBackspaceRepeat = useCallback(() => {
    if (backspaceTimerRef.current) {
      window.clearTimeout(backspaceTimerRef.current);
      backspaceTimerRef.current = null;
    }
    if (backspaceIntervalRef.current) {
      window.clearInterval(backspaceIntervalRef.current);
      backspaceIntervalRef.current = null;
    }
  }, []);

  const handleKeyPointerDown = (
    keyDef: KeyDefinition,
    rowIdx: number,
    colPos: number,
    e: React.PointerEvent
  ) => {
    e.preventDefault();
    setPressedKeyCode(keyDef.code);
    if (keyDef.type === 'shift') {
      setKeyRipple(null);
    } else {
      setKeyRipple((prev) => ({
        code: keyDef.code,
        row: rowIdx,
        colPos,
        id: Date.now() + Math.random(),
        parity: prev ? (prev.parity + 1) % 2 : 0,
      }));
    }

    if (keyDef.type === 'space') {
      spaceDragStartX.current = e.clientX;
      spaceDragAccum.current = 0;
      spaceDidScrub.current = false;
      return;
    }

    if (keyDef.type === 'backspace') {
      bsDragStartX.current = e.clientX;
      bsDidSwipeDelete.current = false;
      backspaceTimerRef.current = window.setTimeout(() => {
        backspaceIntervalRef.current = window.setInterval(() => {
          handleFeedback('delete');
          onBackspace();
        }, 70);
      }, 380);
      return;
    }

    if (keyDef.alts && keyDef.alts.length > 0) {
      clearLongPress();
      longPressTimerRef.current = window.setTimeout(() => {
        triggerHaptic(settings.hapticFeedback, 16);
        setLongPressMenu({ code: keyDef.code, alts: keyDef.alts! });
      }, settings.longPressDelayMs);
    }
  };

  const handleKeyPointerMove = (keyDef: KeyDefinition, e: React.PointerEvent) => {
    if (keyDef.type === 'space' && spaceDragStartX.current !== null) {
      const dx = e.clientX - spaceDragStartX.current;
      if (Math.abs(dx) > 10 || spaceDidScrub.current) {
        spaceDidScrub.current = true;
        spaceDragAccum.current += e.clientX - spaceDragStartX.current;
        spaceDragStartX.current = e.clientX;
        const steps = Math.trunc(spaceDragAccum.current / 12);
        if (steps !== 0) {
          spaceDragAccum.current -= steps * 12;
          onMoveCursor(steps);
        }
      }
    }

    if (keyDef.type === 'backspace' && bsDragStartX.current !== null) {
      const dx = e.clientX - bsDragStartX.current;
      if (dx < -24) {
        clearBackspaceRepeat();
        bsDidSwipeDelete.current = true;
        bsDragStartX.current = e.clientX;
        handleFeedback('delete');
        onDeleteWord();
      }
    }
  };

  const handleKeyPointerUp = (keyDef: KeyDefinition) => {
    clearLongPress();
    clearBackspaceRepeat();
    setPressedKeyCode(null);

    if (longPressMenu && longPressMenu.code === keyDef.code) {
      // Keep alternate picker open for tap selection
      return;
    }

    if (keyDef.type === 'space') {
      const scrubbed = spaceDidScrub.current;
      spaceDragStartX.current = null;
      spaceDidScrub.current = false;
      if (!scrubbed) {
        handleFeedback('space');
        onCommitSpace();
      }
      return;
    }

    if (keyDef.type === 'backspace') {
      const swiped = bsDidSwipeDelete.current;
      bsDragStartX.current = null;
      bsDidSwipeDelete.current = false;
      if (!swiped) {
        handleFeedback('delete');
        onBackspace();
      }
      return;
    }

    if (keyDef.type === 'shift') {
      handleFeedback('modifier');
      const now = Date.now();
      let nextShift: ShiftState;
      if (now - lastShiftTapRef.current < 320 && shiftState === 'shifted') {
        nextShift = 'caps';
      } else if (shiftState === 'off') {
        nextShift = 'shifted';
      } else {
        nextShift = 'off';
      }
      onChangeShift(nextShift);
      setCapsWave((prev) => ({
        id: prev.id + 1,
        dir: nextShift === 'off' ? 'down' : 'up',
      }));
      lastShiftTapRef.current = now;
      return;
    }

    if (keyDef.type === 'layer') {
      handleFeedback('modifier');
      if (keyDef.code === 'LAYER_SYM1') onChangeLayer('symbols1');
      else if (keyDef.code === 'LAYER_SYM2') onChangeLayer('symbols2');
      else onChangeLayer('alpha');
      return;
    }

    if (keyDef.type === 'emoji') {
      handleFeedback('modifier');
      onChangePanel('emoji');
      return;
    }

    if (keyDef.type === 'enter') {
      handleFeedback('enter');
      onSubmit();
      return;
    }

    // Standard character key
    handleFeedback('char');
    const charToInsert =
      layer === 'alpha' && shiftState !== 'off' && keyDef.shiftLabel
        ? keyDef.shiftLabel
        : keyDef.label;
    onInsertText(charToInsert);
  };

  const handleWhisperFlowTap = () => {
    handleFeedback('modifier');
    whisperFlow.toggleListening();
  };

  const isOneHanded = settings.oneHandedMode !== 'off';
  const textMain = isDark ? 'text-white' : 'text-slate-900';
  const textMuted = isDark ? 'text-slate-300' : 'text-slate-600';

  const effectiveKeyStyle = settings.keyStyleMode ?? (settings.showKeyBorders ? 'solid' : 'none');

  const isVoiceListening = whisperFlow.status === 'listening';
  const isVoiceTranscribing = whisperFlow.status === 'transcribing';
  const voiceLevel = whisperFlow.audioLevel;

  const waveOverlayGradient = useMemo(
    () =>
      capsWave.dir === 'up'
        ? `linear-gradient(to top, transparent 0%, rgba(${auraPreset.rgbPrimary}, 0.28) 18%, rgba(${auraPreset.rgbSecondary}, 0.48) 42%, rgba(${auraPreset.rgbTertiary}, 0.42) 58%, rgba(${auraPreset.rgbHighlight}, ${isDark ? 0.38 : 0.64}) 72%, rgba(${auraPreset.rgbSecondary}, 0.16) 88%, transparent 100%)`
        : `linear-gradient(to bottom, transparent 0%, rgba(${auraPreset.rgbPrimary}, 0.26) 18%, rgba(${auraPreset.rgbSecondary}, 0.46) 42%, rgba(${auraPreset.rgbTertiary}, 0.4) 58%, rgba(${auraPreset.rgbHighlight}, ${isDark ? 0.36 : 0.6}) 72%, rgba(${auraPreset.rgbSecondary}, 0.15) 88%, transparent 100%)`,
    [capsWave.dir, auraPreset, isDark]
  );

  return (
    <div className="relative w-full animate-keyboard-enter" style={waveCssVars}>
      {/* Seamless symmetrical rounded upper glass backdrop slowly fading into display */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 -top-14 bottom-0 rounded-t-[36px] overflow-hidden transition-[backdrop-filter,background-color] duration-300"
        style={containerStyle}
      >
        {/* Bidirectional fluid tiny-pixelated wave triggered on Caps/Shift ON (up) and OFF (down) */}
        {capsWave.id > 0 && (
          <div
            key={`caps-tsunami-${capsWave.id}`}
            className={`${
              capsWave.dir === 'up' ? 'animate-tsunami-wave-rise' : 'animate-tsunami-wave-fall'
            } absolute inset-x-0 bottom-0 h-[115%] pointer-events-none`}
            style={{
              backdropFilter: `blur(${settings.waveBlurIntensity}px) saturate(195%)`,
              WebkitBackdropFilter: `blur(${settings.waveBlurIntensity}px) saturate(195%)`,
              background: waveOverlayGradient,
              maskImage:
                'linear-gradient(to top, transparent 0%, black 22%, black 74%, transparent 100%)',
              WebkitMaskImage:
                'linear-gradient(to top, transparent 0%, black 22%, black 74%, transparent 100%)',
            }}
          >
            {/* Tiny pixelated fluid crest shimmer riding the wave */}
            <div
              className="pixel-wave-matrix absolute inset-0 pointer-events-none"
              style={{
                maskImage:
                  'linear-gradient(to top, transparent 10%, rgba(0,0,0,0.92) 46%, rgba(0,0,0,0.98) 58%, transparent 90%)',
                WebkitMaskImage:
                  'linear-gradient(to top, transparent 10%, rgba(0,0,0,0.92) 46%, rgba(0,0,0,0.98) 58%, transparent 90%)',
                mixBlendMode: isDark ? 'screen' : 'overlay',
              }}
            />
          </div>
        )}
      </div>

      {/* Foreground interactive keyboard content */}
      <div className="relative z-10 pt-0.5">
        {/* Quick-tools strip with Settings, Emoji, Clipboard, Blur, and Nād (नाद) Purple Aura Button */}
        <div className="flex items-center justify-between h-10 px-3 gap-1.5">
          <div className="flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                handleFeedback('modifier');
                setToolsExpanded((v) => !v);
              }}
              aria-label="Toggle quick tools"
              className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors ${
                isDark ? 'text-slate-200 hover:bg-white/12' : 'text-slate-700 hover:bg-black/8'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>

            {toolsExpanded && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    handleFeedback('modifier');
                    onChangePanel(activePanel === 'emoji' ? 'keyboard' : 'emoji');
                  }}
                  aria-label="Emoji picker"
                  style={
                    activePanel === 'emoji'
                      ? { backgroundColor: activeAccentHex, color: '#ffffff' }
                      : undefined
                  }
                  className={`w-7 h-7 rounded-lg flex items-center justify-center transition-all duration-150 active:scale-90 ${
                    activePanel === 'emoji'
                      ? 'shadow-sm'
                      : isDark
                      ? 'text-slate-200 hover:bg-white/12'
                      : 'text-slate-700 hover:bg-black/8'
                  }`}
                >
                  <Smile className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    handleFeedback('modifier');
                    onChangePanel(activePanel === 'clipboard' ? 'keyboard' : 'clipboard');
                  }}
                  aria-label="Clipboard history"
                  style={
                    activePanel === 'clipboard'
                      ? { backgroundColor: activeAccentHex, color: '#ffffff' }
                      : undefined
                  }
                  className={`w-7 h-7 rounded-lg flex items-center justify-center transition-all duration-150 active:scale-90 ${
                    activePanel === 'clipboard'
                      ? 'shadow-sm'
                      : isDark
                      ? 'text-slate-200 hover:bg-white/12'
                      : 'text-slate-700 hover:bg-black/8'
                  }`}
                >
                  <Clipboard className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    handleFeedback('modifier');
                    onUpdateSettings({ blurEnabled: !settings.blurEnabled });
                  }}
                  title={settings.blurEnabled ? 'Switch to opaque fallback' : 'Enable live blur'}
                  aria-label="Toggle live blur"
                  style={settings.blurEnabled ? { color: activeAccentHex } : undefined}
                  className={`w-7 h-7 rounded-lg flex items-center justify-center transition-all duration-150 active:scale-90 ${
                    settings.blurEnabled
                      ? isDark
                        ? 'hover:bg-white/12'
                        : 'hover:bg-black/8'
                      : isDark
                      ? 'text-slate-400 hover:bg-white/12'
                      : 'text-slate-500 hover:bg-black/8'
                  }`}
                >
                  <Droplets className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    handleFeedback('modifier');
                    onChangePanel(activePanel === 'settings' ? 'keyboard' : 'settings');
                  }}
                  aria-label="Keyboard settings"
                  style={
                    activePanel === 'settings'
                      ? { backgroundColor: activeAccentHex, color: '#ffffff' }
                      : undefined
                  }
                  className={`w-7 h-7 rounded-lg flex items-center justify-center transition-all duration-150 active:scale-90 ${
                    activePanel === 'settings'
                      ? 'shadow-sm'
                      : isDark
                      ? 'text-slate-200 hover:bg-white/12'
                      : 'text-slate-700 hover:bg-black/8'
                  }`}
                >
                  <Settings className="w-3.5 h-3.5" />
                </button>
              </>
            )}
          </div>

          {!toolsExpanded && settings.showSuggestions && activePanel === 'keyboard' ? (
            <div className="flex-1 min-w-0 flex items-center justify-around px-1 overflow-hidden">
              {predictions.suggestions.map((word, idx) => {
                const isPrimary = idx === 0 && predictions.activeWord.length > 0;
                return (
                  <button
                    key={`inline-${idx}-${word}`}
                    type="button"
                    onClick={() => {
                      handleFeedback('char');
                      onApplySuggestion(word);
                    }}
                    style={{ animationDelay: `${idx * 110}ms` }}
                    className={`animate-suggest-emerge flex-1 h-7 px-1.5 rounded-lg text-[13px] truncate transition-colors ${
                      isPrimary ? 'font-semibold' : 'font-medium'
                    } ${
                      isDark
                        ? 'text-white drop-shadow-[0_1px_6px_rgba(0,0,0,0.65)] hover:bg-white/12'
                        : 'text-slate-900 drop-shadow-[0_1px_6px_rgba(255,255,255,0.7)] hover:bg-black/8'
                    }`}
                  >
                    {word}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="flex-1" />
          )}

          {/* Single Refined Premium Nād (नाद) Purple Aura Button in quick-tools row */}
          <div className="relative flex items-center justify-center shrink-0">
            {/* Audio-reactive purple aura cloud */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -inset-2 rounded-full transition-[transform,opacity,filter] duration-100"
              style={{
                transform:
                  isVoiceListening || isVoiceTranscribing
                    ? `scale(${isVoiceTranscribing ? 1.12 : 1 + voiceLevel * 0.44})`
                    : 'scale(0.95)',
                opacity: isVoiceListening
                  ? 0.54 + voiceLevel * 0.46
                  : isVoiceTranscribing
                  ? 0.76
                  : isDark
                  ? 0.36
                  : 0.25,
                filter: `blur(${
                  isVoiceListening
                    ? Math.round(9 + voiceLevel * 12)
                    : isVoiceTranscribing
                    ? 11
                    : 8
                }px)`,
                background:
                  'radial-gradient(ellipse at center, rgba(192,132,252,0.92) 0%, rgba(147,51,234,0.78) 48%, rgba(88,28,135,0) 76%)',
              }}
            />

            {/* Rotating prismatic purple aura rim */}
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute -inset-[1.5px] rounded-full transition-opacity duration-200 ${
                isVoiceListening || isVoiceTranscribing ? 'animate-whisperflow-spin' : ''
              }`}
              style={{
                transform: isVoiceListening ? `scale(${1 + voiceLevel * 0.05})` : 'scale(1)',
                opacity: isVoiceListening
                  ? 0.78 + voiceLevel * 0.22
                  : isVoiceTranscribing
                  ? 0.88
                  : isDark
                  ? 0.58
                  : 0.46,
                background:
                  'conic-gradient(from 135deg, rgba(168,85,247,0.95), rgba(232,121,249,0.85), rgba(99,102,241,0.85), rgba(192,132,252,0.95), rgba(168,85,247,0.95))',
              }}
            />

            <button
              type="button"
              onClick={handleWhisperFlowTap}
              disabled={isVoiceTranscribing}
              aria-label={
                isVoiceListening
                  ? 'Stop Nād speech dictation'
                  : isVoiceTranscribing
                  ? 'Nād processing speech'
                  : 'Start Nād speech engine'
              }
              title="Nād (नाद) — Tap to speak, tap again to transcribe & refine"
              style={
                isVoiceListening || isVoiceTranscribing
                  ? {
                      background:
                        'linear-gradient(135deg, rgba(88,28,135,0.95) 0%, rgba(126,34,206,0.95) 50%, rgba(147,51,234,0.95) 100%)',
                      boxShadow: `inset 0 1px 0 rgba(255,255,255,0.38), 0 6px 22px -4px rgba(168,85,247,${(
                        0.56 +
                        voiceLevel * 0.44
                      ).toFixed(2)})`,
                    }
                  : {
                      background: isDark
                        ? 'linear-gradient(135deg, rgba(28,18,46,0.88) 0%, rgba(49,24,84,0.84) 100%)'
                        : 'linear-gradient(135deg, rgba(250,245,255,0.92) 0%, rgba(237,225,255,0.9) 100%)',
                      boxShadow: isDark
                        ? 'inset 0 1px 0 rgba(233,213,255,0.28), 0 4px 16px -4px rgba(147,51,234,0.45)'
                        : 'inset 0 1px 0 rgba(255,255,255,0.92), 0 4px 14px -4px rgba(147,51,234,0.28)',
                    }
              }
              className={`relative z-10 h-8 px-2.5 rounded-full flex items-center gap-1.5 backdrop-blur-xl transition-all duration-150 active:scale-[0.96] whitespace-nowrap shrink-0 ${
                isVoiceListening || isVoiceTranscribing
                  ? 'text-white'
                  : isDark
                  ? 'text-purple-50 hover:brightness-110'
                  : 'text-purple-950 hover:brightness-[1.02]'
              }`}
            >
              {/* Luminous mic orb */}
              <span
                className="w-5 h-5 rounded-full flex items-center justify-center shrink-0 transition-transform duration-100"
                style={{
                  transform: isVoiceListening ? `scale(${1 + voiceLevel * 0.16})` : 'scale(1)',
                  background:
                    isVoiceListening || isVoiceTranscribing
                      ? 'linear-gradient(135deg, #c084fc 0%, #9333ea 100%)'
                      : 'linear-gradient(135deg, rgba(168,85,247,0.94) 0%, rgba(126,34,206,0.94) 100%)',
                  boxShadow: `0 0 ${
                    isVoiceListening ? Math.round(8 + voiceLevel * 12) : 8
                  }px rgba(168,85,247,0.75)`,
                }}
              >
                {isVoiceTranscribing ? (
                  <Loader2 className="w-3 h-3 text-white animate-spin" />
                ) : (
                  <Mic className="w-3 h-3 text-white" />
                )}
              </span>

              {/* Sanskrit name & live state */}
              <span className="flex items-baseline gap-1 min-w-0">
                <span className="font-display font-semibold text-[12.5px] tracking-[-0.01em]">
                  Nād
                </span>
                <span className="text-[10px] font-medium opacity-75">
                  {isVoiceTranscribing
                    ? 'Polishing'
                    : isVoiceListening
                    ? 'Listening'
                    : 'नाद'}
                </span>
              </span>

              {/* Live 5-band purple spectrum inside button when active, subtle sparkle at idle */}
              {isVoiceListening || isVoiceTranscribing ? (
                <span className="flex items-center gap-[2px] h-3.5 w-5 justify-end shrink-0" aria-hidden="true">
                  {whisperFlow.spectrum.map((band, idx) => {
                    const barPct = isVoiceTranscribing
                      ? 38 + (idx % 2) * 34
                      : Math.max(24, Math.round(band * 100));
                    return (
                      <span
                        key={idx}
                        className="w-[2.5px] rounded-full transition-[height] duration-75"
                        style={{
                          height: `${barPct}%`,
                          background: 'linear-gradient(to top, #e9d5ff, #ffffff)',
                          boxShadow: '0 0 6px rgba(233,213,255,0.9)',
                        }}
                      />
                    );
                  })}
                </span>
              ) : (
                <Sparkles className="w-3 h-3 shrink-0 opacity-75" />
              )}
            </button>
          </div>
        </div>

        {/* Active Nād mode switcher or dismissible error banner */}
        {(isVoiceListening || isVoiceTranscribing || whisperFlow.errorMessage) && (
          <div className="px-3 pb-1 flex justify-center">
            {whisperFlow.errorMessage ? (
              <div
                className={`animate-panel-fade flex items-center justify-between gap-2 px-3 py-1 rounded-xl text-[11px] border max-w-full ${
                  isDark
                    ? 'bg-rose-950/80 border-rose-500/35 text-rose-100'
                    : 'bg-rose-50/95 border-rose-300 text-rose-900'
                }`}
              >
                <span className="truncate">{whisperFlow.errorMessage}</span>
                <button
                  type="button"
                  onClick={whisperFlow.dismissError}
                  aria-label="Dismiss speech error"
                  className="p-0.5 rounded hover:bg-black/10 shrink-0"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ) : (
              <div
                className={`animate-panel-fade inline-flex items-center gap-1 p-0.5 rounded-full border backdrop-blur-md ${
                  isDark
                    ? 'bg-purple-950/60 border-purple-400/30 text-purple-100'
                    : 'bg-purple-50/90 border-purple-400/35 text-purple-950'
                }`}
              >
                {(['clean', 'concise', 'verbatim'] as WhisperFlowMode[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => onUpdateSettings({ whisperflowMode: m })}
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-medium capitalize transition-colors ${
                      (settings.whisperflowMode ?? 'clean') === m
                        ? 'bg-purple-600 text-white shadow-xs'
                        : isDark
                        ? 'text-purple-200/80 hover:bg-white/10'
                        : 'text-purple-800/80 hover:bg-purple-200/50'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Dedicated Suggestion Strip emerging as a slow spreading wave */}
        {toolsExpanded && settings.showSuggestions && activePanel === 'keyboard' && (
          <div className="flex items-center justify-around h-8 px-2.5 overflow-hidden">
            {predictions.suggestions.map((word, idx) => {
              const isPrimary = idx === 0 && predictions.activeWord.length > 0;
              return (
                <React.Fragment key={`slot-${idx}`}>
                  {idx > 0 && (
                    <span
                      aria-hidden="true"
                      className={`w-px h-3.5 shrink-0 ${
                        isDark ? 'bg-white/14' : 'bg-slate-900/12'
                      }`}
                    />
                  )}
                  <button
                    key={`suggest-${idx}-${word}`}
                    type="button"
                    onClick={() => {
                      handleFeedback('char');
                      onApplySuggestion(word);
                    }}
                    style={{ animationDelay: `${idx * 110}ms` }}
                    className={`animate-suggest-emerge flex-1 h-7 px-2 mx-0.5 rounded-lg text-[13px] tracking-[-0.01em] truncate transition-colors ${
                      isPrimary ? 'font-semibold' : 'font-medium opacity-90 hover:opacity-100'
                    } ${
                      isDark
                        ? 'text-white drop-shadow-[0_1px_8px_rgba(0,0,0,0.75)] hover:bg-white/12'
                        : 'text-slate-900 drop-shadow-[0_1px_8px_rgba(255,255,255,0.85)] hover:bg-black/8'
                    }`}
                  >
                    {word}
                  </button>
                </React.Fragment>
              );
            })}
          </div>
        )}

      {/* Active keyboard body */}
      {activePanel === 'emoji' ? (
        <div key="panel-emoji" className="animate-panel-fade">
          <EmojiPanel
            isDark={isDark}
            heightPx={panelBodyHeight}
            recentEmojis={recentEmojis}
            onSelectEmoji={(emoji) => {
              handleFeedback('char');
              onRecordEmoji(emoji);
              onInsertText(emoji);
            }}
            onBackspace={() => {
              handleFeedback('delete');
              onBackspace();
            }}
            onReturnToAlpha={() => onChangePanel('keyboard')}
          />
        </div>
      ) : activePanel === 'clipboard' ? (
        <div key="panel-clipboard" className="animate-panel-fade">
          <ClipboardPanel
            isDark={isDark}
            heightPx={panelBodyHeight}
            enabled={settings.clipboardEnabled}
            items={clipboardItems}
            draftText={draftText}
            onToggleEnabled={() => onUpdateSettings({ clipboardEnabled: !settings.clipboardEnabled })}
            onPasteItem={(text) => {
              handleFeedback('char');
              onInsertText(text);
            }}
            onTogglePin={onTogglePinClip}
            onDeleteItem={onDeleteClip}
            onSaveDraft={onSaveDraftToClip}
            onReturnToAlpha={() => onChangePanel('keyboard')}
          />
        </div>
      ) : activePanel === 'settings' ? (
        <div key="panel-settings" className="animate-panel-fade">
          <InPhoneSettingsSheet
            isDark={isDark}
            settings={settings}
            onUpdateSettings={onUpdateSettings}
            onResetDefaults={onResetDefaults}
            onClose={() => onChangePanel('keyboard')}
          />
        </div>
      ) : (
        /* Main Key Grid (with optional One-Handed rail) */
        <div key={`panel-grid-${layer}`} className="animate-panel-fade flex items-stretch px-1.5 pt-2 pb-1.5 select-none touch-none">
          {isOneHanded && settings.oneHandedMode === 'right' && (
            <OneHandedRail
              isDark={isDark}
              side="right"
              onFlip={() => onUpdateSettings({ oneHandedMode: 'left' })}
              onExpand={() => onUpdateSettings({ oneHandedMode: 'off' })}
            />
          )}

          <div
            className={`flex flex-col ${isOneHanded ? 'w-[84%]' : 'w-full'}`}
            style={{ gap: `${alphaGap}px` }}
          >
            {rows.map((row, rIdx) => {
              const isSecondAlphaRow = layer === 'alpha' && row.length === 9;
              const isBottomRow = rIdx === rows.length - 1;
              const rowHeight = isBottomRow ? bottomHeight : alphaHeight;
              const rowGap = isBottomRow ? bottomGap : alphaGap;
              return (
                <div
                  key={`row-${layer}-${rIdx}`}
                  className={`flex items-center justify-center ${
                    isSecondAlphaRow ? 'px-3.5' : ''
                  }`}
                  style={{ gap: `${rowGap}px` }}
                >
                  {row.map((keyDef, kIdx) => {
                    const isPressed = pressedKeyCode === keyDef.code;
                    const isModifier =
                      keyDef.type === 'shift' ||
                      keyDef.type === 'backspace' ||
                      keyDef.type === 'layer' ||
                      keyDef.type === 'emoji' ||
                      keyDef.type === 'comma' ||
                      keyDef.type === 'period';
                    const isEnter = keyDef.type === 'enter';

                    let effectiveWeight = keyDef.widthWeight ?? 1;
                    if (isBottomRow) {
                      if (keyDef.type === 'space') {
                        effectiveWeight = settings.spacebarWidthWeight ?? 4.1;
                      } else if (keyDef.type === 'emoji') {
                        effectiveWeight = settings.emojiKeyWidthWeight ?? 1.0;
                      } else if (keyDef.type === 'layer') {
                        effectiveWeight = 1.22 * (settings.bottomUtilityWidthWeight ?? 1.15);
                      } else if (keyDef.type === 'comma' || keyDef.type === 'period') {
                        effectiveWeight = 0.82 * (settings.bottomUtilityWidthWeight ?? 1.15);
                      } else if (keyDef.type === 'enter') {
                        effectiveWeight = 1.35 * (settings.bottomUtilityWidthWeight ?? 1.15);
                      }
                    }

                    const rowIndexFromStart =
                      capsWave.dir === 'up' ? rows.length - 1 - rIdx : rIdx;
                    const distFromCenter = Math.abs(kIdx - (row.length - 1) / 2);
                    const rowStepMs = Math.round((settings.waveSpeedMs * 0.48) / Math.max(1, rows.length));
                    const waveDelayMs = rowIndexFromStart * rowStepMs + Math.round(distFromCenter * 18);

                    const waveAnimClass =
                      capsWave.id === 0
                        ? ''
                        : capsWave.dir === 'up'
                        ? capsWave.id % 2 === 1
                          ? 'animate-key-tsunami-up-a'
                          : 'animate-key-tsunami-up-b'
                        : capsWave.id % 2 === 1
                        ? 'animate-key-tsunami-down-a'
                        : 'animate-key-tsunami-down-b';

                    const sheenAnimClass =
                      capsWave.id === 0
                        ? ''
                        : capsWave.dir === 'up'
                        ? capsWave.id % 2 === 1
                          ? 'animate-key-sheen-up-a'
                          : 'animate-key-sheen-up-b'
                        : capsWave.id % 2 === 1
                        ? 'animate-key-sheen-down-a'
                        : 'animate-key-sheen-down-b';

                    // Normalized horizontal coordinate (0..10) for outward colored gradient blur wave
                    const colPos = ((kIdx + 0.5) / row.length) * 10;
                    const isSelfMotionBlurred = keyRipple && keyRipple.code === keyDef.code;
                    let neighborClass = '';
                    let neighborStyle: React.CSSProperties | undefined;
                    let bloomDelayMs = 0;
                    let bloomStrength = 0;

                    if (isSelfMotionBlurred) {
                      neighborClass =
                        keyRipple.parity === 0
                          ? 'animate-key-press-motion-blur-a'
                          : 'animate-key-press-motion-blur-b';
                      bloomStrength = 1;
                    } else if (keyRipple) {
                      const dx = colPos - keyRipple.colPos;
                      const dy = rIdx - keyRipple.row;
                      const dist = Math.hypot(dx, dy);
                      if (dist > 0.1 && dist <= 3.8) {
                        const nx = dx / dist;
                        const ny = dy / dist;
                        const strength = Math.max(0.24, 1 - dist / 4.0);
                        bloomStrength = strength * 0.82;
                        bloomDelayMs = Math.round(dist * 42);
                        neighborClass =
                          keyRipple.parity === 0
                            ? 'animate-key-neighbor-blur-a'
                            : 'animate-key-neighbor-blur-b';
                        neighborStyle = {
                          '--wave-dx': `${(nx * 1.45 * strength).toFixed(2)}px`,
                          '--wave-dy': `${(ny * 1.45 * strength).toFixed(2)}px`,
                          animationDelay: `${bloomDelayMs}ms`,
                        } as React.CSSProperties;
                      }
                    }

                    const bloomAnimClass =
                      bloomStrength > 0 && keyRipple
                        ? keyRipple.parity === 0
                          ? 'animate-key-color-bloom-a'
                          : 'animate-key-color-bloom-b'
                        : '';

                    const displayLabel =
                      layer === 'alpha' && shiftState !== 'off' && keyDef.shiftLabel
                        ? keyDef.shiftLabel
                        : keyDef.label;

                    const keyAlpha = isModifier
                      ? Math.min(0.92, settings.keycapOpacity + 0.04)
                      : settings.keycapOpacity;
                    const activeKeyRgb = isModifier ? modifierRgb : keyRgb;
                    const depthColor = isDark
                      ? 'rgba(0, 0, 0, 0.55)'
                      : 'rgba(15, 23, 42, 0.18)';

                    const borderColorRgba =
                      effectiveKeyStyle === 'neon'
                        ? `rgba(${auraPreset.rgbSecondary}, ${borderOpacity.toFixed(2)})`
                        : isDark
                        ? `rgba(255, 255, 255, ${borderOpacity.toFixed(2)})`
                        : `rgba(15, 23, 42, ${Math.min(0.85, borderOpacity * 0.72).toFixed(2)})`;

                    const computedShadows: string[] = [];
                    if (keyDepthPx > 0 && !isPressed) {
                      computedShadows.push(`0 ${keyDepthPx}px 0 ${depthColor}`);
                    }
                    if (!isEnter && effectiveKeyStyle === 'neon') {
                      computedShadows.push(
                        `0 0 ${Math.round(8 + auraStrength * 10)}px rgba(${auraPreset.rgbSecondary}, ${(
                          borderOpacity * 0.65
                        ).toFixed(2)})`,
                        `inset 0 0 6px rgba(${auraPreset.rgbHighlight}, ${(borderOpacity * 0.3).toFixed(2)})`
                      );
                    }
                    if (!isEnter && effectiveKeyStyle === 'double') {
                      computedShadows.push(
                        `inset 0 0 0 ${Math.max(1, borderWidthPx).toFixed(1)}px ${
                          isDark ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.65)'
                        }`
                      );
                    }
                    if (!isEnter && auraStrength > 0) {
                      computedShadows.push(
                        `inset 0 1px 0 rgba(${auraPreset.rgbHighlight}, ${(
                          auraStrength * (isDark ? 0.36 : 0.72)
                        ).toFixed(3)})`,
                        `inset 0 -1px 0 rgba(${auraPreset.rgbTertiary}, ${(
                          auraStrength * 0.2
                        ).toFixed(3)})`
                      );
                    }

                    const activeBorderStyle: React.CSSProperties =
                      effectiveKeyStyle === 'solid' ||
                      effectiveKeyStyle === 'neon' ||
                      effectiveKeyStyle === 'double'
                        ? {
                            borderWidth: `${borderWidthPx}px`,
                            borderStyle: 'solid',
                            borderColor: borderColorRgba,
                          }
                        : {
                            borderWidth: '1px',
                            borderStyle: 'solid',
                            borderColor: 'transparent',
                          };

                    const perKeyBlurStyle: React.CSSProperties =
                      settings.blurEnabled && keyBlurPx > 0 && !isEnter
                        ? {
                            backdropFilter: `blur(${keyBlurPx}px) saturate(${keySatPct}%)`,
                            WebkitBackdropFilter: `blur(${keyBlurPx}px) saturate(${keySatPct}%)`,
                          }
                        : {};

                    const pressedScale = isPressed ? keyScale * 0.96 : keyScale;

                    const keyStyle: React.CSSProperties = isEnter
                      ? {
                          background:
                            auraStrength > 0.08
                              ? `linear-gradient(${keyGradientAngle}deg, ${activeAccentHex} 0%, rgb(${auraPreset.rgbSecondary}) 62%, rgb(${auraPreset.rgbTertiary}) 100%)`
                              : activeAccentHex,
                          flexGrow: effectiveWeight,
                          flexBasis: 0,
                          height: `${rowHeight}px`,
                          borderRadius: resolvedRadiusCss,
                          transform: `scale(${pressedScale.toFixed(3)})`,
                          boxShadow:
                            keyDepthPx > 0 && !isPressed
                              ? `0 ${keyDepthPx}px 0 rgba(15, 23, 42, 0.25)`
                              : undefined,
                        }
                      : {
                          backgroundColor: `rgba(${activeKeyRgb}, ${
                            isPressed ? Math.min(0.95, keyAlpha + 0.16) : keyAlpha
                          })`,
                          flexGrow: effectiveWeight,
                          flexBasis: 0,
                          height: `${rowHeight}px`,
                          borderRadius: resolvedRadiusCss,
                          transform: `scale(${pressedScale.toFixed(3)})`,
                          ...activeBorderStyle,
                          ...perKeyBlurStyle,
                          ...(computedShadows.length > 0
                            ? { boxShadow: computedShadows.join(', ') }
                            : {}),
                        };

                    const showAltHint =
                      layer === 'alpha' &&
                      !isModifier &&
                      keyDef.alts &&
                      keyDef.alts.length > 0 &&
                      !settings.showNumberRow &&
                      /^\d$/.test(keyDef.alts[0]);

                    return (
                      <div
                        key={keyDef.code}
                        className={`relative flex ${waveAnimClass}`}
                        style={{
                          flexGrow: effectiveWeight,
                          flexBasis: 0,
                          ...(capsWave.id > 0 ? { animationDelay: `${waveDelayMs}ms` } : {}),
                        }}
                      >
                        {/* Key-press floating preview bubble blooming out from colored aura blur */}
                        {settings.popupOnKeypress &&
                          isPressed &&
                          !isModifier &&
                          !isEnter &&
                          keyDef.type !== 'space' &&
                          !longPressMenu && (
                            <div
                              style={{
                                borderColor: `rgba(${auraPreset.rgbSecondary}, 0.5)`,
                                boxShadow: `0 10px 24px -6px rgba(${auraPreset.rgbPrimary}, 0.45)`,
                              }}
                              className={`animate-key-popup-wave pointer-events-none absolute -top-11 left-1/2 w-10 h-10 rounded-xl flex items-center justify-center text-lg font-display font-semibold shadow-lg z-40 border ${
                                isDark
                                  ? 'bg-slate-800 text-white'
                                  : 'bg-white text-slate-900'
                              }`}
                            >
                              {displayLabel}
                            </div>
                          )}

                        {/* Long-press alternate characters tray */}
                        {longPressMenu && longPressMenu.code === keyDef.code && (
                          <div
                            className={`absolute -top-12 left-1/2 -translate-x-1/2 flex items-center gap-0.5 p-1 rounded-xl shadow-xl z-50 border ${
                              isDark
                                ? 'bg-slate-900/95 border-white/20 text-white'
                                : 'bg-white/95 border-slate-200 text-slate-900'
                            }`}
                          >
                            {longPressMenu.alts.map((alt) => (
                              <button
                                key={alt}
                                type="button"
                                onClick={() => {
                                  handleFeedback('char');
                                  onInsertText(alt);
                                  setLongPressMenu(null);
                                }}
                                className="w-8 h-8 rounded-lg flex items-center justify-center text-sm font-medium hover:bg-blue-600 hover:text-white transition-colors"
                              >
                                {alt}
                              </button>
                            ))}
                          </div>
                        )}

                        <div className={`w-full flex ${neighborClass}`} style={neighborStyle}>
                          <button
                            type="button"
                            onPointerDown={(e) => handleKeyPointerDown(keyDef, rIdx, colPos, e)}
                            onPointerMove={(e) => handleKeyPointerMove(keyDef, e)}
                            onPointerUp={() => handleKeyPointerUp(keyDef)}
                            onPointerCancel={() => {
                              clearLongPress();
                              clearBackspaceRepeat();
                              setPressedKeyCode(null);
                            }}
                            style={keyStyle}
                            aria-label={keyDef.label}
                            className={`relative overflow-hidden w-full flex items-center justify-center transition-transform duration-100 ${
                              keycapShape === 'chamfer' ? 'keycap-chamfer' : ''
                            } ${isEnter ? 'text-white shadow-sm' : textMain}`}
                          >
                            {/* Future AI Aura Gradient & neural prism rim on keycaps */}
                            {!isEnter && auraStrength > 0 && (
                              <span
                                aria-hidden="true"
                                className="pointer-events-none absolute inset-0"
                                style={{
                                  borderRadius: resolvedRadiusCss,
                                  background: `linear-gradient(${keyGradientAngle}deg, rgba(${auraPreset.rgbPrimary}, ${(
                                    auraStrength * (isDark ? 0.28 : 0.19)
                                  ).toFixed(3)}) 0%, rgba(${auraPreset.rgbSecondary}, ${(
                                    auraStrength * (isDark ? 0.16 : 0.11)
                                  ).toFixed(3)}) 50%, rgba(${auraPreset.rgbTertiary}, ${(
                                    auraStrength * (isDark ? 0.25 : 0.16)
                                  ).toFixed(3)}) 100%)`,
                                }}
                              />
                            )}
                            {/* Faded yet clearly visible keycap rim style */}
                            {!isEnter && effectiveKeyStyle === 'faded' && (
                              <span
                                aria-hidden="true"
                                className="pointer-events-none absolute inset-0"
                                style={{
                                  borderRadius: resolvedRadiusCss,
                                  border: `${borderWidthPx}px solid ${borderColorRgba}`,
                                  maskImage:
                                    'linear-gradient(to bottom, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.52) 55%, rgba(0,0,0,0.14) 100%)',
                                  WebkitMaskImage:
                                    'linear-gradient(to bottom, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.52) 55%, rgba(0,0,0,0.14) 100%)',
                                }}
                              />
                            )}
                            {/* Synchronized fluid + tiny-pixelated Caps crest shimmer */}
                            {capsWave.id > 0 && (
                              <span
                                aria-hidden="true"
                                className={`pointer-events-none absolute inset-0 ${sheenAnimClass}`}
                                style={{
                                  borderRadius: resolvedRadiusCss,
                                  animationDelay: `${waveDelayMs}ms`,
                                  background: `linear-gradient(${
                                    capsWave.dir === 'up' ? 'to top' : 'to bottom'
                                  }, transparent 0%, rgba(${auraPreset.rgbSecondary}, 0.34) 38%, rgba(${
                                    auraPreset.rgbTertiary
                                  }, 0.34) 52%, rgba(${auraPreset.rgbHighlight}, ${
                                    isDark ? 0.48 : 0.76
                                  }) 62%, transparent 100%)`,
                                }}
                              >
                                <span
                                  className="pixel-wave-matrix absolute inset-0"
                                  style={{ opacity: isDark ? 0.45 : 0.36 }}
                                />
                              </span>
                            )}
                            {/* Colored gradient blur bloom on key press & wave neighbors */}
                            {bloomAnimClass && keyRipple && (
                              <span
                                key={`bloom-${keyRipple.id}-${keyDef.code}`}
                                aria-hidden="true"
                                className={`pointer-events-none absolute inset-[-18%] ${bloomAnimClass}`}
                                style={{
                                  animationDelay: `${bloomDelayMs}ms`,
                                  background: `radial-gradient(circle at 50% 50%, rgba(${
                                    auraPreset.rgbHighlight
                                  }, ${(0.62 * bloomStrength).toFixed(2)}) 0%, rgba(${
                                    auraPreset.rgbSecondary
                                  }, ${(0.64 * bloomStrength).toFixed(2)}) 34%, rgba(${
                                    auraPreset.rgbTertiary
                                  }, ${(0.48 * bloomStrength).toFixed(2)}) 66%, rgba(${
                                    auraPreset.rgbPrimary
                                  }, 0) 100%)`,
                                }}
                              />
                            )}
                            {/* Key-press spreading colored aura gradient ripple */}
                            {keyRipple && keyRipple.code === keyDef.code && (
                              <span
                                key={`ripple-${keyRipple.id}`}
                                aria-hidden="true"
                                className="animate-key-wave-ripple pointer-events-none absolute inset-0 m-auto w-11 h-11 rounded-full"
                                style={{
                                  background: isEnter
                                    ? 'radial-gradient(circle, rgba(255,255,255,0.75) 0%, rgba(255,255,255,0.18) 45%, rgba(255,255,255,0) 76%)'
                                    : `radial-gradient(circle, rgba(${auraPreset.rgbHighlight}, ${
                                        isDark ? 0.72 : 0.56
                                      }) 0%, rgba(${auraPreset.rgbSecondary}, ${
                                        isDark ? 0.68 : 0.5
                                      }) 32%, rgba(${auraPreset.rgbTertiary}, ${
                                        isDark ? 0.48 : 0.36
                                      }) 58%, rgba(${auraPreset.rgbPrimary}, 0) 80%)`,
                                }}
                              />
                            )}
                          {showAltHint && (
                            <span
                              className={`absolute top-0.5 right-1 text-[8px] font-mono opacity-55 ${textMuted}`}
                            >
                              {keyDef.alts![0]}
                            </span>
                          )}

                          {keyDef.type === 'shift' ? (
                            shiftState === 'caps' ? (
                              <ArrowBigUpDash
                                className="w-[18px] h-[18px] transition-colors duration-150"
                                style={{ color: activeAccentHex }}
                              />
                            ) : (
                              <ArrowBigUp
                                className={`w-[18px] h-[18px] transition-colors duration-150 ${
                                  shiftState === 'shifted' ? 'fill-current' : ''
                                }`}
                                style={
                                  shiftState === 'shifted'
                                    ? { color: activeAccentHex }
                                    : undefined
                                }
                              />
                            )
                          ) : keyDef.type === 'backspace' ? (
                            <Delete className="w-[17px] h-[17px]" />
                          ) : keyDef.type === 'emoji' ? (
                            <Smile className="w-[17px] h-[17px]" />
                          ) : keyDef.type === 'enter' ? (
                            <CornerDownLeft className="w-[17px] h-[17px]" />
                          ) : keyDef.type === 'space' ? (
                            <span className={`text-[10px] font-medium opacity-65 ${textMuted}`}>
                              {isVoiceListening
                                ? 'Nād Listening...'
                                : isVoiceTranscribing
                                ? 'Nād Polishing...'
                                : 'BlurBoard'}
                            </span>
                          ) : (
                            <span
                              className={`font-display leading-none ${keyFontWeightClass}`}
                              style={{
                                fontSize:
                                  keyDef.type === 'layer'
                                    ? `${Math.round(11 * keyFontScale)}px`
                                    : `${Math.round(17 * keyFontScale)}px`,
                              }}
                            >
                              {displayLabel}
                            </span>
                          )}
                        </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>

          {isOneHanded && settings.oneHandedMode === 'left' && (
            <OneHandedRail
              isDark={isDark}
              side="left"
              onFlip={() => onUpdateSettings({ oneHandedMode: 'right' })}
              onExpand={() => onUpdateSettings({ oneHandedMode: 'off' })}
            />
          )}
        </div>
      )}

      {/* Dismiss overlay if longPressMenu open */}
      {longPressMenu && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setLongPressMenu(null)}
        />
      )}

      {/* Bottom Android IME navigation strip */}
      <div className="flex items-center justify-between px-5 pb-2 pt-0.5">
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label="Hide keyboard"
          className={`w-8 h-6 rounded-md flex items-center justify-center transition-all duration-150 active:scale-90 ${
            isDark ? 'text-slate-300 hover:bg-white/10' : 'text-slate-600 hover:bg-black/8'
          }`}
        >
          <ChevronDown className="w-4 h-4" />
        </button>

        <div
          className={`w-24 h-1 rounded-full ${
            isDark ? 'bg-white/30' : 'bg-black/25'
          }`}
        />

        <button
          type="button"
          onClick={() =>
            onUpdateSettings({
              oneHandedMode: settings.oneHandedMode === 'off' ? 'right' : 'off',
            })
          }
          aria-label="Toggle one-handed mode"
          title="Toggle one-handed mode"
          className={`w-8 h-6 rounded-md flex items-center justify-center transition-all duration-150 active:scale-90 ${
            isDark ? 'text-slate-300 hover:bg-white/10' : 'text-slate-600 hover:bg-black/8'
          }`}
        >
          {isOneHanded ? <Maximize2 className="w-3.5 h-3.5" /> : <Minimize2 className="w-3.5 h-3.5" />}
        </button>
      </div>
      </div>
    </div>
  );
});

interface OneHandedRailProps {
  isDark: boolean;
  side: 'left' | 'right';
  onFlip: () => void;
  onExpand: () => void;
}

const OneHandedRail: React.FC<OneHandedRailProps> = React.memo(({ isDark, onFlip, onExpand }) => (
  <div className="w-[16%] flex flex-col items-center justify-center gap-3 px-1">
    <button
      type="button"
      onClick={onExpand}
      title="Full width keyboard"
      aria-label="Full width keyboard"
      className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all duration-150 active:scale-90 ${
        isDark ? 'bg-white/12 text-white hover:bg-white/20' : 'bg-black/8 text-slate-800 hover:bg-black/15'
      }`}
    >
      <Maximize2 className="w-4 h-4" />
    </button>
    <button
      type="button"
      onClick={onFlip}
      title="Switch side"
      aria-label="Switch one-handed side"
      className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all duration-150 active:scale-90 ${
        isDark ? 'bg-white/12 text-white hover:bg-white/20' : 'bg-black/8 text-slate-800 hover:bg-black/15'
      }`}
    >
      <ArrowLeftRight className="w-4 h-4" />
    </button>
  </div>
));
