import React from 'react';
import { Clipboard, Pin, PinOff, Plus, Trash2 } from 'lucide-react';
import { ClipboardItem } from '../types/keyboard';

interface ClipboardPanelProps {
  isDark: boolean;
  heightPx: number;
  enabled: boolean;
  items: ClipboardItem[];
  draftText: string;
  onToggleEnabled: () => void;
  onPasteItem: (text: string) => void;
  onTogglePin: (id: string) => void;
  onDeleteItem: (id: string) => void;
  onSaveDraft: () => void;
  onReturnToAlpha: () => void;
}

export const ClipboardPanel: React.FC<ClipboardPanelProps> = React.memo(({
  isDark,
  heightPx,
  enabled,
  items,
  draftText,
  onToggleEnabled,
  onPasteItem,
  onTogglePin,
  onDeleteItem,
  onSaveDraft,
  onReturnToAlpha,
}) => {
  const pinnedItems = items.filter((i) => i.pinned);
  const recentItems = items.filter((i) => !i.pinned);
  const mutedText = isDark ? 'text-slate-300' : 'text-slate-600';
  const cardBg = isDark
    ? 'bg-white/10 hover:bg-white/15 border-white/10 text-white'
    : 'bg-white/65 hover:bg-white/85 border-black/8 text-slate-900';

  return (
    <div className="flex flex-col select-none" style={{ height: `${heightPx}px` }}>
      {/* Header */}
      <div
        className={`flex items-center justify-between px-3 py-2 border-b ${
          isDark ? 'border-white/10' : 'border-black/10'
        }`}
      >
        <div className="flex items-center gap-2">
          <Clipboard className={`w-3.5 h-3.5 ${mutedText}`} />
          <span className={`text-xs font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>
            Clipboard
          </span>
        </div>

        <div className="flex items-center gap-2">
          {enabled && draftText.trim().length > 0 && (
            <button
              type="button"
              onClick={onSaveDraft}
              className="flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium bg-blue-600 text-white hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3 h-3" />
              Clip draft
            </button>
          )}
          <button
            type="button"
            role="switch"
            aria-checked={enabled}
            onClick={onToggleEnabled}
            className={`relative w-9 h-5 rounded-full transition-colors duration-200 ${
              enabled ? 'bg-blue-600' : isDark ? 'bg-white/20' : 'bg-black/20'
            }`}
            title="Toggle clipboard history"
          >
            <span
              className={`block w-3.5 h-3.5 rounded-full bg-white shadow-sm transition-transform duration-200 ease-[cubic-bezier(0.34,1.45,0.64,1)] ${
                enabled ? 'translate-x-4.5' : 'translate-x-1'
              }`}
            />
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto scrollbar-thin px-2.5 py-2 space-y-2.5">
        {!enabled ? (
          <div className="animate-panel-fade h-full flex flex-col items-center justify-center text-center px-6">
            <Clipboard className={`w-7 h-7 mb-2 opacity-60 ${mutedText}`} />
            <p className={`text-xs font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>
              Clipboard history is paused
            </p>
            <p className={`text-[11px] mt-1 ${mutedText}`}>
              Turn on the switch above to save copied snippets and pin frequent phrases.
            </p>
          </div>
        ) : items.length === 0 ? (
          <div className="animate-panel-fade h-full flex flex-col items-center justify-center text-center px-6">
            <p className={`text-xs font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>
              Your clipboard is empty
            </p>
            <p className={`text-[11px] mt-1 ${mutedText}`}>
              Copy any chat bubble above or clip your current draft to reuse it here.
            </p>
          </div>
        ) : (
          <>
            {pinnedItems.length > 0 && (
              <div>
                <div className={`text-[10px] font-medium px-1 mb-1 ${mutedText}`}>Pinned</div>
                <div className="grid grid-cols-2 gap-1.5">
                  {pinnedItems.map((item) => (
                    <div
                      key={item.id}
                      className={`animate-chat-enter group relative rounded-xl border p-2 transition-all duration-150 active:scale-[0.98] ${cardBg}`}
                    >
                      <button
                        type="button"
                        onClick={() => onPasteItem(item.text)}
                        className="w-full text-left text-[11px] leading-snug line-clamp-3 pr-5"
                      >
                        {item.text}
                      </button>
                      <div className="mt-1.5 flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => onTogglePin(item.id)}
                          aria-label="Unpin clip"
                          className="p-1 rounded hover:bg-black/10 dark:hover:bg-white/10 text-blue-500 transition-colors"
                        >
                          <PinOff className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteItem(item.id)}
                          aria-label="Delete clip"
                          className="p-1 rounded hover:bg-black/10 dark:hover:bg-white/10 opacity-70 hover:opacity-100 transition-opacity"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {recentItems.length > 0 && (
              <div>
                <div className={`text-[10px] font-medium px-1 mb-1 ${mutedText}`}>Recent</div>
                <div className="grid grid-cols-2 gap-1.5">
                  {recentItems.map((item) => (
                    <div
                      key={item.id}
                      className={`animate-chat-enter group relative rounded-xl border p-2 transition-all duration-150 active:scale-[0.98] ${cardBg}`}
                    >
                      <button
                        type="button"
                        onClick={() => onPasteItem(item.text)}
                        className="w-full text-left text-[11px] leading-snug line-clamp-3"
                      >
                        {item.text}
                      </button>
                      <div className="mt-1.5 flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => onTogglePin(item.id)}
                          aria-label="Pin clip"
                          className="p-1 rounded hover:bg-black/10 dark:hover:bg-white/10 opacity-70 hover:opacity-100 transition-opacity"
                        >
                          <Pin className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteItem(item.id)}
                          aria-label="Delete clip"
                          className="p-1 rounded hover:bg-black/10 dark:hover:bg-white/10 opacity-70 hover:opacity-100 transition-opacity"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Bottom strip */}
      <div
        className={`flex items-center justify-between px-2.5 py-1.5 border-t ${
          isDark ? 'border-white/10' : 'border-black/10'
        }`}
      >
        <button
          type="button"
          onClick={onReturnToAlpha}
          className={`px-2.5 h-8 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
            isDark
              ? 'bg-white/12 text-white hover:bg-white/20'
              : 'bg-black/8 text-slate-900 hover:bg-black/15'
          }`}
        >
          ABC
        </button>
        <span className={`text-[11px] ${mutedText}`}>Tap any snippet to paste</span>
      </div>
    </div>
  );
});
