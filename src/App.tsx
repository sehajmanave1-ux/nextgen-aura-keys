import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { BlurKeyboard } from './components/BlurKeyboard';
import { PhonePlayground } from './components/PhonePlayground';
import { SettingsInspector } from './components/SettingsInspector';
import {
  backspaceAndroid,
  commitToAndroid,
  deleteWordAndroid,
  isNativeAndroidIme,
  moveCursorAndroid,
  sendEnterAndroid,
  triggerAndroidHaptic,
} from './utils/androidBridge';
import {
  AURA_THEME_PRESETS,
  DEFAULT_SETTINGS,
  INITIAL_CHAT_MESSAGES,
  INITIAL_CLIPBOARD_ITEMS,
  TINT_PRESETS,
  WALLPAPER_PRESETS,
  WAVE_AURA_PRESETS,
} from './data/presets';
import {
  ActiveKeyboardPanel,
  AutoCorrectSnapshot,
  ChatMessage,
  ClipboardItem,
  KeyboardLayer,
  KeyboardSettings,
  SettingsTab,
  ShiftState,
  TintPresetId,
  WaveAuraId,
} from './types/keyboard';
import { getPredictions } from './utils/predictionEngine';

const STORAGE_SETTINGS_KEY = 'blurboard_settings_v1';
const STORAGE_CLIPBOARD_KEY = 'blurboard_clipboard_v1';
const STORAGE_RECENT_EMOJI_KEY = 'blurboard_recent_emojis_v1';
const DEFAULT_RECENT_EMOJIS = ['😀', '🔥', '✨', '👍', '❤️', '☕', '🏔️', '⌨️'];

const LEGACY_TINT_MAP: Record<string, TintPresetId> = {
  twilight: 'iris',
  botanical: 'sage',
  glacier: 'frost',
  midnight: 'obsidian',
};

const LEGACY_WAVE_MAP: Record<string, WaveAuraId> = {
  cyber: 'plasma',
  cobalt: 'ocean',
  hologram: 'violet',
  rose: 'crimson',
};

function loadStoredSettings(): KeyboardSettings {
  try {
    const raw = localStorage.getItem(STORAGE_SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const merged: KeyboardSettings = { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };

    const mappedTint = LEGACY_TINT_MAP[merged.tintPreset] ?? merged.tintPreset;
    merged.tintPreset = TINT_PRESETS.some((t) => t.id === mappedTint)
      ? mappedTint
      : DEFAULT_SETTINGS.tintPreset;

    const mappedWave = LEGACY_WAVE_MAP[merged.waveAuraColor] ?? merged.waveAuraColor;
    merged.waveAuraColor = WAVE_AURA_PRESETS.some((w) => w.id === mappedWave)
      ? mappedWave
      : DEFAULT_SETTINGS.waveAuraColor;

    if (!WALLPAPER_PRESETS.some((wp) => wp.id === merged.wallpaperId)) {
      merged.wallpaperId = DEFAULT_SETTINGS.wallpaperId;
    }

    if (
      merged.activeAuraThemeId &&
      !AURA_THEME_PRESETS.some((a) => a.id === merged.activeAuraThemeId)
    ) {
      merged.activeAuraThemeId = undefined;
    }

    return merged;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function loadStoredClipboard(): ClipboardItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_CLIPBOARD_KEY);
    if (!raw) return INITIAL_CLIPBOARD_ITEMS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : INITIAL_CLIPBOARD_ITEMS;
  } catch {
    return INITIAL_CLIPBOARD_ITEMS;
  }
}

function loadStoredRecentEmojis(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_RECENT_EMOJI_KEY);
    if (!raw) return DEFAULT_RECENT_EMOJIS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : DEFAULT_RECENT_EMOJIS;
  } catch {
    return DEFAULT_RECENT_EMOJIS;
  }
}

export default function App() {
  const [settings, setSettings] = useState<KeyboardSettings>(loadStoredSettings);
  const [studioDark, setStudioDark] = useState<boolean>(false);
  const [inspectorTab, setInspectorTab] = useState<SettingsTab>('blur');

  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_CHAT_MESSAGES);
  const [draftText, setDraftText] = useState<string>('');
  const [cursorPos, setCursorPos] = useState<number>(0);
  const [keyboardOpen, setKeyboardOpen] = useState<boolean>(true);
  const [activePanel, setActivePanel] = useState<ActiveKeyboardPanel>('keyboard');
  const [layer, setLayer] = useState<KeyboardLayer>('alpha');
  const [shiftState, setShiftState] = useState<ShiftState>('shifted');
  const [lastAutoCorrect, setLastAutoCorrect] = useState<AutoCorrectSnapshot | null>(null);

  const [clipboardItems, setClipboardItems] = useState<ClipboardItem[]>(loadStoredClipboard);
  const [recentEmojis, setRecentEmojis] = useState<string[]>(loadStoredRecentEmojis);

  const lastSpaceTapRef = useRef<number>(0);

  // Sync Tailwind dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (studioDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [studioDark]);

  // Persist settings, clipboard, and recent emojis
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage quota errors
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CLIPBOARD_KEY, JSON.stringify(clipboardItems));
    } catch {
      // Ignore storage quota errors
    }
  }, [clipboardItems]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_RECENT_EMOJI_KEY, JSON.stringify(recentEmojis));
    } catch {
      // Ignore storage quota errors
    }
  }, [recentEmojis]);

  const activeWallpaper = useMemo(
    () => WALLPAPER_PRESETS.find((w) => w.id === settings.wallpaperId) ?? WALLPAPER_PRESETS[0],
    [settings.wallpaperId]
  );

  const isKeyboardDark = useMemo(() => {
    if (settings.themeMode === 'dark') return true;
    if (settings.themeMode === 'light') return false;
    return activeWallpaper.recommendedDark;
  }, [settings.themeMode, activeWallpaper.recommendedDark]);

  const textBeforeCursor = draftText.slice(0, cursorPos);
  const predictions = useMemo(
    () =>
      getPredictions(
        textBeforeCursor,
        settings.personalDictionary,
        settings.blockOffensiveWords
      ),
    [textBeforeCursor, settings.personalDictionary, settings.blockOffensiveWords]
  );

  const computeAutoShift = (nextTextBeforeCursor: string): ShiftState => {
    if (shiftState === 'caps') return 'caps';
    if (!settings.autoCapitalize) return 'off';
    if (nextTextBeforeCursor.length === 0) return 'shifted';
    if (/[.!?]\s+$/.test(nextTextBeforeCursor)) return 'shifted';
    return 'off';
  };

  const handleUpdateSettings = useCallback((patch: Partial<KeyboardSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleResetDefaults = useCallback(() => {
    try {
      localStorage.removeItem(STORAGE_SETTINGS_KEY);
      localStorage.removeItem(STORAGE_CLIPBOARD_KEY);
      localStorage.removeItem(STORAGE_RECENT_EMOJI_KEY);
    } catch {
      // Ignore storage errors
    }
    setSettings(DEFAULT_SETTINGS);
    setClipboardItems(INITIAL_CLIPBOARD_ITEMS);
    setRecentEmojis(DEFAULT_RECENT_EMOJIS);
    setMessages(INITIAL_CHAT_MESSAGES);
    setDraftText('');
    setCursorPos(0);
    setLastAutoCorrect(null);
    setLayer('alpha');
    setShiftState('shifted');
    setActivePanel('keyboard');
    setKeyboardOpen(true);
  }, []);

  const handleInsertText = (text: string) => {
    commitToAndroid(text);
    triggerAndroidHaptic(9);
    setLastAutoCorrect(null);
    const before = draftText.slice(0, cursorPos);
    const after = draftText.slice(cursorPos);
    const nextText = before + text + after;
    const nextCursor = cursorPos + text.length;
    setDraftText(nextText);
    setCursorPos(nextCursor);

    if (shiftState !== 'caps') {
      setShiftState(computeAutoShift(before + text));
    }
  };

  const handleCommitSpace = () => {
    const now = Date.now();
    const before = draftText.slice(0, cursorPos);
    const after = draftText.slice(cursorPos);

    // Check double-space-to-period
    if (
      settings.doubleSpacePeriod &&
      now - lastSpaceTapRef.current < 360 &&
      before.length >= 2 &&
      before.endsWith(' ') &&
      !/[\s.!?]$/.test(before.slice(0, -1))
    ) {
      lastSpaceTapRef.current = 0;
      if (isNativeAndroidIme()) {
        backspaceAndroid();
        commitToAndroid('. ');
        triggerAndroidHaptic(9);
      }
      const convertedBefore = before.slice(0, -1) + '. ';
      const nextText = convertedBefore + after;
      const nextCursor = convertedBefore.length;
      setDraftText(nextText);
      setCursorPos(nextCursor);
      setLastAutoCorrect(null);
      if (shiftState !== 'caps') {
        setShiftState(settings.autoCapitalize ? 'shifted' : 'off');
      }
      return;
    }

    lastSpaceTapRef.current = now;
    commitToAndroid(' ');
    triggerAndroidHaptic(9);

    // Check autocorrect on active token
    if (
      settings.autoCorrect &&
      predictions.activeWord.length >= 2 &&
      predictions.autoCorrectCandidate &&
      predictions.autoCorrectCandidate !== predictions.activeWord
    ) {
      const start = predictions.wordStartIndex;
      const corrected = predictions.autoCorrectCandidate;
      if (isNativeAndroidIme()) {
        for (let i = 0; i < predictions.activeWord.length + 1; i++) {
          backspaceAndroid();
        }
        commitToAndroid(corrected + ' ');
      }
      const updatedBefore = before.slice(0, start) + corrected + ' ';
      const nextText = updatedBefore + after;
      const nextCursor = updatedBefore.length;
      setDraftText(nextText);
      setCursorPos(nextCursor);
      setLastAutoCorrect({
        original: predictions.activeWord,
        corrected,
        startIndex: start,
        endIndex: updatedBefore.length,
      });
      if (shiftState !== 'caps') {
        setShiftState(computeAutoShift(updatedBefore));
      }
      return;
    }

    setLastAutoCorrect(null);
    const nextBefore = before + ' ';
    setDraftText(nextBefore + after);
    setCursorPos(nextBefore.length);
    if (shiftState !== 'caps') {
      setShiftState(computeAutoShift(nextBefore));
    }
  };

  const handleUndoAutoCorrect = () => {
    if (!lastAutoCorrect) return;
    const { original, startIndex, endIndex } = lastAutoCorrect;
    const before = draftText.slice(0, startIndex);
    const after = draftText.slice(endIndex);
    const nextText = before + original + ' ' + after;
    const nextCursor = startIndex + original.length + 1;
    setDraftText(nextText);
    setCursorPos(nextCursor);
    setLastAutoCorrect(null);
  };

  const handleBackspace = () => {
    backspaceAndroid();
    triggerAndroidHaptic(9);

    // Immediate backspace after autocorrect reverts the correction (classic Gboard behavior)
    if (lastAutoCorrect && cursorPos === lastAutoCorrect.endIndex) {
      const { original, startIndex, endIndex } = lastAutoCorrect;
      const nextText = draftText.slice(0, startIndex) + original + draftText.slice(endIndex);
      setDraftText(nextText);
      setCursorPos(startIndex + original.length);
      setLastAutoCorrect(null);
      return;
    }

    setLastAutoCorrect(null);
    if (cursorPos === 0) return;

    // Handle multi-byte emoji deletion cleanly
    const before = draftText.slice(0, cursorPos);
    const chars = Array.from(before);
    chars.pop();
    const updatedBefore = chars.join('');
    const nextText = updatedBefore + draftText.slice(cursorPos);
    setDraftText(nextText);
    setCursorPos(updatedBefore.length);
    if (shiftState !== 'caps') {
      setShiftState(computeAutoShift(updatedBefore));
    }
  };

  const handleDeleteWord = () => {
    deleteWordAndroid();
    triggerAndroidHaptic(12);
    setLastAutoCorrect(null);
    if (cursorPos === 0) return;
    const before = draftText.slice(0, cursorPos);
    const trimmedRight = before.replace(/\s+$/, '');
    const updatedBefore = trimmedRight.replace(/[^\s]+$/, '');
    const nextText = updatedBefore + draftText.slice(cursorPos);
    setDraftText(nextText);
    setCursorPos(updatedBefore.length);
    if (shiftState !== 'caps') {
      setShiftState(computeAutoShift(updatedBefore));
    }
  };

  const handleMoveCursor = (delta: number) => {
    moveCursorAndroid(delta);
    setCursorPos((prev) => Math.max(0, Math.min(draftText.length, prev + delta)));
  };

  const handleApplySuggestion = (word: string) => {
    setLastAutoCorrect(null);
    if (isNativeAndroidIme()) {
      for (let i = 0; i < predictions.activeWord.length; i++) {
        backspaceAndroid();
      }
      commitToAndroid(word + ' ');
      triggerAndroidHaptic(9);
    }
    const before = draftText.slice(0, cursorPos);
    const after = draftText.slice(cursorPos);
    const updatedBefore =
      predictions.activeWord.length > 0
        ? before.slice(0, predictions.wordStartIndex) + word + ' '
        : before + word + ' ';
    setDraftText(updatedBefore + after);
    setCursorPos(updatedBefore.length);
    if (shiftState !== 'caps') {
      setShiftState(computeAutoShift(updatedBefore));
    }
  };

  const handleSendMessage = () => {
    if (isNativeAndroidIme()) {
      sendEnterAndroid();
      triggerAndroidHaptic(14);
      setDraftText('');
      setCursorPos(0);
      return;
    }
    const trimmed = draftText.trim();
    if (!trimmed) return;
    const now = new Date();
    const timestamp = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
    const nextMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      sender: 'me',
      text: trimmed,
      timestamp,
    };
    setMessages((prev) => [...prev, nextMsg]);
    setDraftText('');
    setCursorPos(0);
    setLastAutoCorrect(null);
    setShiftState(settings.autoCapitalize ? 'shifted' : 'off');
  };

  const handleCopyToClipboard = (text: string) => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).catch(() => undefined);
    }
    if (!settings.clipboardEnabled) return;
    setClipboardItems((prev) => {
      const filtered = prev.filter((item) => item.text !== text);
      return [
        {
          id: `clip-${Date.now()}`,
          text,
          pinned: false,
          createdAt: Date.now(),
        },
        ...filtered,
      ].slice(0, 24);
    });
  };

  const handleTogglePinClip = useCallback((id: string) => {
    setClipboardItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, pinned: !item.pinned } : item))
    );
  }, []);

  const handleDeleteClip = useCallback((id: string) => {
    setClipboardItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const handleClearUnpinnedClips = useCallback(() => {
    setClipboardItems((prev) => prev.filter((item) => item.pinned));
  }, []);

  const handleRecordEmoji = useCallback((emoji: string) => {
    setRecentEmojis((prev) => [emoji, ...prev.filter((e) => e !== emoji)].slice(0, 16));
  }, []);

  const handleDraftChange = useCallback((text: string, nextCursor: number) => {
    setDraftText(text);
    setCursorPos(nextCursor);
  }, []);

  const handleResetChat = useCallback(() => {
    setMessages(INITIAL_CHAT_MESSAGES);
  }, []);

  const handleOpenKeyboard = useCallback(() => {
    setKeyboardOpen(true);
    setActivePanel('keyboard');
  }, []);

  const handlePasteClip = useCallback((text: string) => {
    setKeyboardOpen(true);
    handleInsertText(text);
  }, []);

  const isImeMode = isNativeAndroidIme();

  if (isImeMode) {
    return (
      <div className="w-full h-screen bg-transparent flex flex-col justify-end select-none overflow-hidden touch-none">
        <BlurKeyboard
          settings={settings}
          isDark={isKeyboardDark}
          activePanel={activePanel}
          onChangePanel={setActivePanel}
          shiftState={shiftState}
          onChangeShift={setShiftState}
          layer={layer}
          onChangeLayer={setLayer}
          predictions={predictions}
          draftText={draftText}
          recentEmojis={recentEmojis}
          clipboardItems={clipboardItems}
          onInsertText={handleInsertText}
          onCommitSpace={handleCommitSpace}
          onBackspace={handleBackspace}
          onDeleteWord={handleDeleteWord}
          onMoveCursor={handleMoveCursor}
          onApplySuggestion={handleApplySuggestion}
          onSubmit={handleSendMessage}
          onToggleCollapse={() => {
            sendEnterAndroid();
          }}
          onUpdateSettings={handleUpdateSettings}
          onResetDefaults={handleResetDefaults}
          onTogglePinClip={handleTogglePinClip}
          onDeleteClip={handleDeleteClip}
          onSaveDraftToClip={() => {
            if (draftText.trim()) {
              handleCopyToClipboard(draftText.trim());
            }
          }}
          onRecordEmoji={handleRecordEmoji}
        />
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] bg-[#F4F6F9] dark:bg-[#0B0E14] text-slate-900 dark:text-slate-100 transition-colors flex flex-col">
      {/* Desktop Top Bar (3-zone Top Bar Contract; hidden on narrow mobile where phone fills edge-to-edge) */}
      <header className="hidden lg:flex items-center justify-between gap-8 max-w-7xl w-full mx-auto px-8 py-4 border-b border-slate-200/80 dark:border-slate-800/80">
        <a
          href="#top"
          className="text-lg font-display font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
        >
          BlurBoard
        </a>

        <nav className="flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-400">
          <button
            type="button"
            onClick={() => setInspectorTab('blur')}
            className={`hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 ${
              inspectorTab === 'blur' ? 'text-slate-900 dark:text-white underline underline-offset-4' : ''
            }`}
          >
            Blur &amp; Themes
          </button>
          <button
            type="button"
            onClick={() => setInspectorTab('keycaps')}
            className={`hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 ${
              inspectorTab === 'keycaps' ? 'text-slate-900 dark:text-white underline underline-offset-4' : ''
            }`}
          >
            Keycap Studio
          </button>
          <button
            type="button"
            onClick={() => setInspectorTab('preferences')}
            className={`hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 ${
              inspectorTab === 'preferences'
                ? 'text-slate-900 dark:text-white underline underline-offset-4'
                : ''
            }`}
          >
            Preferences
          </button>
          <button
            type="button"
            onClick={() => setInspectorTab('correction')}
            className={`hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 ${
              inspectorTab === 'correction'
                ? 'text-slate-900 dark:text-white underline underline-offset-4'
                : ''
            }`}
          >
            Correction
          </button>
          <button
            type="button"
            onClick={() => setInspectorTab('clipboard')}
            className={`hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 ${
              inspectorTab === 'clipboard'
                ? 'text-slate-900 dark:text-white underline underline-offset-4'
                : ''
            }`}
          >
            Clipboard
          </button>
        </nav>

        <div className="shrink-0">
          <button
            type="button"
            onClick={() => setStudioDark((v) => !v)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
          >
            {studioDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            <span>{studioDark ? 'Light Studio' : 'Dark Studio'}</span>
          </button>
        </div>
      </header>

      {/* Main Content Workspace */}
      <main className="flex-1 w-full max-w-7xl mx-auto lg:px-8 lg:py-6 flex flex-col lg:grid lg:grid-cols-12 lg:gap-8 lg:items-center">
        {/* Focal Anchor: Interactive Mobile Phone Playground */}
        <div className="lg:col-span-5 flex items-center justify-center w-full">
          <PhonePlayground
            settings={settings}
            isKeyboardDark={isKeyboardDark}
            messages={messages}
            draftText={draftText}
            cursorPos={cursorPos}
            keyboardOpen={keyboardOpen}
            activePanel={activePanel}
            shiftState={shiftState}
            layer={layer}
            predictions={predictions}
            lastAutoCorrect={lastAutoCorrect}
            recentEmojis={recentEmojis}
            clipboardItems={clipboardItems}
            onSetKeyboardOpen={setKeyboardOpen}
            onChangePanel={setActivePanel}
            onChangeShift={setShiftState}
            onChangeLayer={setLayer}
            onDraftChange={handleDraftChange}
            onInsertText={handleInsertText}
            onCommitSpace={handleCommitSpace}
            onBackspace={handleBackspace}
            onDeleteWord={handleDeleteWord}
            onMoveCursor={handleMoveCursor}
            onApplySuggestion={handleApplySuggestion}
            onUndoAutoCorrect={handleUndoAutoCorrect}
            onSendMessage={handleSendMessage}
            onCopyToClipboard={handleCopyToClipboard}
            onResetChat={handleResetChat}
            onUpdateSettings={handleUpdateSettings}
            onResetDefaults={handleResetDefaults}
            onTogglePinClip={handleTogglePinClip}
            onDeleteClip={handleDeleteClip}
            onRecordEmoji={handleRecordEmoji}
          />
        </div>

        {/* Desktop Side-by-Side Gboard & Blur Inspector */}
        <div className="hidden lg:block lg:col-span-7 h-[820px] max-h-[calc(100dvh-8.5rem)]">
          <SettingsInspector
            settings={settings}
            activeTab={inspectorTab}
            onChangeTab={setInspectorTab}
            clipboardItems={clipboardItems}
            onUpdateSettings={handleUpdateSettings}
            onResetDefaults={handleResetDefaults}
            onPasteClip={handlePasteClip}
            onAddClip={handleCopyToClipboard}
            onTogglePinClip={handleTogglePinClip}
            onDeleteClip={handleDeleteClip}
            onClearUnpinnedClips={handleClearUnpinnedClips}
            onOpenKeyboard={handleOpenKeyboard}
          />
        </div>
      </main>
    </div>
  );
}
