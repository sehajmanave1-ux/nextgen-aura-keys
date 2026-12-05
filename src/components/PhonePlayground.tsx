import React, { useEffect, useRef, useState } from 'react';
import {
  BatteryMedium,
  Check,
  Copy,
  Image as ImageIcon,
  Keyboard as KeyboardIcon,
  RotateCcw,
  Send,
  Settings,
  Smile,
  Undo2,
  Wifi,
} from 'lucide-react';
import { WALLPAPER_PRESETS } from '../data/presets';
import {
  ActiveKeyboardPanel,
  AutoCorrectSnapshot,
  ChatMessage,
  ClipboardItem,
  KeyboardLayer,
  KeyboardSettings,
  ShiftState,
} from '../types/keyboard';
import { PredictionResult } from '../utils/predictionEngine';
import { BlurKeyboard } from './BlurKeyboard';

interface PhonePlaygroundProps {
  settings: KeyboardSettings;
  isKeyboardDark: boolean;
  messages: ChatMessage[];
  draftText: string;
  cursorPos: number;
  keyboardOpen: boolean;
  activePanel: ActiveKeyboardPanel;
  shiftState: ShiftState;
  layer: KeyboardLayer;
  predictions: PredictionResult;
  lastAutoCorrect: AutoCorrectSnapshot | null;
  recentEmojis: string[];
  clipboardItems: ClipboardItem[];
  onSetKeyboardOpen: (open: boolean) => void;
  onChangePanel: (panel: ActiveKeyboardPanel) => void;
  onChangeShift: (next: ShiftState) => void;
  onChangeLayer: (next: KeyboardLayer) => void;
  onDraftChange: (text: string, nextCursor: number) => void;
  onInsertText: (text: string) => void;
  onCommitSpace: () => void;
  onBackspace: () => void;
  onDeleteWord: () => void;
  onMoveCursor: (delta: number) => void;
  onApplySuggestion: (word: string) => void;
  onUndoAutoCorrect: () => void;
  onSendMessage: () => void;
  onCopyToClipboard: (text: string) => void;
  onResetChat: () => void;
  onUpdateSettings: (patch: Partial<KeyboardSettings>) => void;
  onResetDefaults: () => void;
  onTogglePinClip: (id: string) => void;
  onDeleteClip: (id: string) => void;
  onRecordEmoji: (emoji: string) => void;
}

export const PhonePlayground: React.FC<PhonePlaygroundProps> = React.memo(({
  settings,
  isKeyboardDark,
  messages,
  draftText,
  cursorPos,
  keyboardOpen,
  activePanel,
  shiftState,
  layer,
  predictions,
  lastAutoCorrect,
  recentEmojis,
  clipboardItems,
  onSetKeyboardOpen,
  onChangePanel,
  onChangeShift,
  onChangeLayer,
  onDraftChange,
  onInsertText,
  onCommitSpace,
  onBackspace,
  onDeleteWord,
  onMoveCursor,
  onApplySuggestion,
  onUndoAutoCorrect,
  onSendMessage,
  onCopyToClipboard,
  onResetChat,
  onUpdateSettings,
  onResetDefaults,
  onTogglePinClip,
  onDeleteClip,
  onRecordEmoji,
}) => {
  const [wallpaperLoadError, setWallpaperLoadError] = useState(false);
  const [failedChatImages, setFailedChatImages] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const copiedTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copiedTimerRef.current) window.clearTimeout(copiedTimerRef.current);
    };
  }, []);

  const activeWallpaper =
    WALLPAPER_PRESETS.find((w) => w.id === settings.wallpaperId) ?? WALLPAPER_PRESETS[0];

  useEffect(() => {
    setWallpaperLoadError(false);
  }, [activeWallpaper.id]);

  // Keep textarea selection synced with cursorPos
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    if (document.activeElement === el) {
      el.setSelectionRange(cursorPos, cursorPos);
    }
  }, [cursorPos, draftText]);

  // Scroll to bottom when new message sent
  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;
    container.scrollTo({ top: container.scrollHeight, behavior: 'smooth' });
  }, [messages.length]);

  const cycleWallpaper = () => {
    const idx = WALLPAPER_PRESETS.findIndex((w) => w.id === activeWallpaper.id);
    const next = WALLPAPER_PRESETS[(idx + 1) % WALLPAPER_PRESETS.length];
    onUpdateSettings({ wallpaperId: next.id });
  };

  const handleCopyMessage = (msg: ChatMessage) => {
    onCopyToClipboard(msg.text);
    setCopiedId(msg.id);
    if (copiedTimerRef.current) window.clearTimeout(copiedTimerRef.current);
    copiedTimerRef.current = window.setTimeout(() => setCopiedId(null), 1400);
  };

  const alphaRowH = settings.alphaKeyHeightPx ?? 45;
  const bottomRowH = settings.bottomRowHeightPx ?? 46;
  const rowGapPx = settings.alphaKeyGapPx ?? 4;
  const standardRowCount = settings.showNumberRow ? 4 : 3;
  const gridHeight = standardRowCount * alphaRowH + bottomRowH + standardRowCount * rowGapPx + 18;
  const keyboardReserveHeight = keyboardOpen
    ? gridHeight + 138
    : 76;

  return (
    <div className="relative w-full max-w-[410px] h-[100dvh] lg:h-[820px] lg:max-h-[calc(100dvh-2.5rem)] mx-auto lg:rounded-[44px] lg:p-[10px] lg:bg-slate-900 lg:shadow-[0_28px_70px_-15px_rgba(15,23,42,0.45)] lg:ring-1 lg:ring-white/15 flex flex-col overflow-hidden">
      {/* Screen surface */}
      <div className="relative flex-1 w-full h-full lg:rounded-[34px] overflow-hidden bg-slate-950 flex flex-col">
        {/* Layer 1: Dynamic Wallpaper Backdrop */}
        <div
          className="absolute inset-0 z-0 transition-all duration-500"
          style={{ background: activeWallpaper.cssGradient }}
        >
          {activeWallpaper.imageUrl && !wallpaperLoadError && (
            <img
              key={activeWallpaper.id}
              src={activeWallpaper.imageUrl}
              alt={activeWallpaper.name}
              referrerPolicy="no-referrer"
              onError={() => setWallpaperLoadError(true)}
              className="animate-panel-fade w-full h-full object-cover"
            />
          )}
        </div>

        {/* Layer 2: Scrolling Chat Conversation (extends underneath translucent keyboard!) */}
        <div
          ref={scrollContainerRef}
          className="relative z-10 flex-1 overflow-y-auto scrollbar-thin px-3 pt-20 space-y-3"
          style={{ paddingBottom: `${keyboardReserveHeight}px` }}
        >
          <div className="flex justify-center">
            <span className="px-2.5 py-1 rounded-lg text-[11px] font-medium bg-black/35 text-white/90 backdrop-blur-md">
              Scroll chat behind the translucent keyboard
            </span>
          </div>

          {messages.map((msg) => {
            const isMe = msg.sender === 'me';
            const bubbleClass = isMe
              ? 'bg-blue-600/90 text-white ml-auto'
              : isKeyboardDark
              ? 'bg-slate-900/86 text-slate-100 border border-white/10'
              : 'bg-white/88 text-slate-900 border border-white/60';

            return (
              <div
                key={msg.id}
                className={`animate-chat-enter group flex flex-col max-w-[84%] ${isMe ? 'ml-auto items-end' : 'items-start'}`}
              >
                <div
                  className={`rounded-2xl px-3.5 py-2.5 shadow-sm backdrop-blur-md transition-colors duration-200 ${bubbleClass}`}
                >
                  {msg.imageUrl && (
                    <div className="mb-2 overflow-hidden rounded-xl bg-slate-800">
                      {!failedChatImages[msg.id] ? (
                        <img
                          src={msg.imageUrl}
                          alt={msg.imageCaption || 'Shared photo'}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setFailedChatImages((prev) => ({ ...prev, [msg.id]: true }))
                          }
                          className="w-full h-40 object-cover"
                        />
                      ) : (
                        <div className="w-full h-36 flex flex-col items-center justify-center bg-gradient-to-br from-slate-700 to-slate-900 text-slate-300 text-xs gap-1">
                          <ImageIcon className="w-5 h-5" />
                          <span>{msg.imageCaption || 'Photo preview'}</span>
                        </div>
                      )}
                      {msg.imageCaption && (
                        <div className="px-2.5 py-1.5 text-[11px] opacity-85 bg-black/25 text-white">
                          {msg.imageCaption}
                        </div>
                      )}
                    </div>
                  )}

                  {msg.linkCard && (
                    <div
                      className={`mb-2 rounded-xl p-2.5 border ${
                        isMe
                          ? 'bg-white/12 border-white/20'
                          : isKeyboardDark
                          ? 'bg-white/8 border-white/10'
                          : 'bg-slate-900/5 border-slate-900/10'
                      }`}
                    >
                      <div className="text-[10px] font-mono opacity-75">{msg.linkCard.domain}</div>
                      <div className="text-xs font-semibold mt-0.5">{msg.linkCard.title}</div>
                      <div className="text-[11px] opacity-85 mt-0.5 leading-snug">
                        {msg.linkCard.description}
                      </div>
                    </div>
                  )}

                  <p className="text-[13.5px] leading-relaxed whitespace-pre-wrap break-words">
                    {msg.text}
                  </p>

                  <div className="mt-1 flex items-center justify-end gap-2 text-[10px] opacity-70">
                    <button
                      type="button"
                      onClick={() => handleCopyMessage(msg)}
                      title="Copy to Gboard clipboard"
                      className="inline-flex items-center gap-1 hover:opacity-100 transition-opacity"
                    >
                      {copiedId === msg.id ? (
                        <>
                          <Check className="w-3 h-3" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{msg.timestamp}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Layer 3: Sticky Frosted Top Status & Chat App Bar */}
        <header
          className={`absolute top-0 left-0 right-0 z-20 px-4 pt-2.5 pb-2.5 border-b backdrop-blur-md ${
            isKeyboardDark
              ? 'bg-slate-950/65 border-white/10 text-white'
              : 'bg-white/70 border-black/8 text-slate-900'
          }`}
        >
          {/* Phone status strip */}
          <div className="flex items-center justify-between text-[11px] font-medium mb-1.5 opacity-85">
            <span className="font-mono tabular-nums">09:41</span>
            <div className="hidden lg:block w-16 h-3.5 rounded-full bg-black/80" />
            <div className="flex items-center gap-1.5">
              <Wifi className="w-3.5 h-3.5" />
              <BatteryMedium className="w-4 h-4" />
            </div>
          </div>

          {/* Chat header */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-full bg-blue-600 text-white font-display font-semibold text-xs flex items-center justify-center shrink-0">
                AK
              </div>
              <div className="min-w-0">
                <div className="text-sm font-display font-semibold truncate">Alex Rivera</div>
                <div className="text-[11px] opacity-75 truncate">
                  {activeWallpaper.name} · {settings.blurEnabled ? `${settings.blurRadius}px blur` : 'Opaque mode'}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={cycleWallpaper}
                title="Switch backdrop wallpaper"
                aria-label="Switch backdrop wallpaper"
                className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all duration-150 active:scale-90 ${
                  isKeyboardDark ? 'hover:bg-white/12' : 'hover:bg-black/8'
                }`}
              >
                <ImageIcon className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onResetChat}
                title="Reset sample chat"
                aria-label="Reset sample chat"
                className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all duration-150 active:scale-90 ${
                  isKeyboardDark ? 'hover:bg-white/12' : 'hover:bg-black/8'
                }`}
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  onSetKeyboardOpen(true);
                  onChangePanel(activePanel === 'settings' ? 'keyboard' : 'settings');
                }}
                title="Open keyboard settings"
                aria-label="Open keyboard settings"
                className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all duration-150 active:scale-90 ${
                  activePanel === 'settings' && keyboardOpen
                    ? 'bg-blue-600 text-white'
                    : isKeyboardDark
                    ? 'hover:bg-white/12'
                    : 'hover:bg-black/8'
                }`}
              >
                <Settings className="w-4 h-4" />
              </button>
            </div>
          </div>
        </header>

        {/* Layer 4: Docked Bottom Composer + BlurKeyboard Overlay */}
        <div className="absolute bottom-0 left-0 right-0 z-30 flex flex-col">
          {/* Autocorrect undo banner */}
          {lastAutoCorrect && (
            <div className="animate-pill-enter px-3 pb-1.5 flex justify-center">
              <button
                type="button"
                onClick={onUndoAutoCorrect}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-medium bg-slate-900/85 text-white backdrop-blur-md shadow-md hover:bg-slate-900 transition-all duration-150 active:scale-95"
              >
                <Undo2 className="w-3 h-3" />
                <span>
                  Corrected "{lastAutoCorrect.original}" → "{lastAutoCorrect.corrected}" · Undo
                </span>
              </button>
            </div>
          )}

          {/* Chat Composer Bar */}
          <div className="relative z-40 px-2.5 pb-3">
            <div
              className={`flex items-end gap-1.5 px-2.5 py-1.5 rounded-2xl border shadow-sm backdrop-blur-md ${
                isKeyboardDark
                  ? 'bg-slate-900/82 border-white/15 text-white'
                  : 'bg-white/88 border-white/75 text-slate-900'
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  onSetKeyboardOpen(true);
                  onChangePanel(activePanel === 'emoji' ? 'keyboard' : 'emoji');
                }}
                aria-label="Open emojis"
                className="w-8 h-8 rounded-xl flex items-center justify-center opacity-75 hover:opacity-100 shrink-0 transition-all duration-150 active:scale-90"
              >
                <Smile className="w-[18px] h-[18px]" />
              </button>

              <textarea
                ref={inputRef}
                rows={1}
                value={draftText}
                onFocus={() => onSetKeyboardOpen(true)}
                onClick={(e) => {
                  onSetKeyboardOpen(true);
                  const target = e.currentTarget;
                  onDraftChange(draftText, target.selectionStart ?? draftText.length);
                }}
                onKeyUp={(e) => {
                  const target = e.currentTarget;
                  onDraftChange(draftText, target.selectionStart ?? draftText.length);
                }}
                onChange={(e) => {
                  onDraftChange(e.target.value, e.target.selectionStart ?? e.target.value.length);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    onSendMessage();
                  }
                }}
                placeholder="Type with BlurKeyboard..."
                className="flex-1 bg-transparent py-1.5 text-[13.5px] leading-snug outline-none resize-none max-h-20 placeholder:opacity-60"
              />

              {!keyboardOpen && (
                <button
                  type="button"
                  onClick={() => onSetKeyboardOpen(true)}
                  aria-label="Show keyboard"
                  className="w-8 h-8 rounded-xl flex items-center justify-center opacity-75 hover:opacity-100 shrink-0 transition-all duration-150 active:scale-90"
                >
                  <KeyboardIcon className="w-[18px] h-[18px]" />
                </button>
              )}

              <button
                type="button"
                onClick={onSendMessage}
                disabled={!draftText.trim()}
                aria-label="Send message"
                className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-all duration-150 active:scale-90 ${
                  draftText.trim()
                    ? 'bg-blue-600 text-white hover:bg-blue-700'
                    : 'opacity-40 cursor-not-allowed'
                }`}
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Translucent Blur Keyboard Overlay */}
          {keyboardOpen && (
            <BlurKeyboard
              settings={settings}
              isDark={isKeyboardDark}
              activePanel={activePanel}
              onChangePanel={onChangePanel}
              shiftState={shiftState}
              onChangeShift={onChangeShift}
              layer={layer}
              onChangeLayer={onChangeLayer}
              predictions={predictions}
              draftText={draftText}
              recentEmojis={recentEmojis}
              clipboardItems={clipboardItems}
              onInsertText={onInsertText}
              onCommitSpace={onCommitSpace}
              onBackspace={onBackspace}
              onDeleteWord={onDeleteWord}
              onMoveCursor={onMoveCursor}
              onApplySuggestion={onApplySuggestion}
              onSubmit={onSendMessage}
              onToggleCollapse={() => onSetKeyboardOpen(false)}
              onUpdateSettings={onUpdateSettings}
              onResetDefaults={onResetDefaults}
              onTogglePinClip={onTogglePinClip}
              onDeleteClip={onDeleteClip}
              onSaveDraftToClip={() => {
                if (draftText.trim()) {
                  onCopyToClipboard(draftText.trim());
                }
              }}
              onRecordEmoji={onRecordEmoji}
            />
          )}
        </div>
      </div>
    </div>
  );
});
