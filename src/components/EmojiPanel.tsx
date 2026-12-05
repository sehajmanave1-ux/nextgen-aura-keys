import React, { useMemo, useState } from 'react';
import { Delete, Search } from 'lucide-react';
import { EMOJI_CATEGORIES } from '../data/presets';

interface EmojiPanelProps {
  isDark: boolean;
  heightPx: number;
  recentEmojis: string[];
  onSelectEmoji: (emoji: string) => void;
  onBackspace: () => void;
  onReturnToAlpha: () => void;
}

export const EmojiPanel: React.FC<EmojiPanelProps> = React.memo(({
  isDark,
  heightPx,
  recentEmojis,
  onSelectEmoji,
  onBackspace,
  onReturnToAlpha,
}) => {
  const [activeCategory, setActiveCategory] = useState<string>(EMOJI_CATEGORIES[0].id);
  const [searchQuery, setSearchQuery] = useState('');

  const filteredEmojis = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      const cat = EMOJI_CATEGORIES.find((c) => c.id === activeCategory) ?? EMOJI_CATEGORIES[0];
      return cat.emojis.map((e) => e.char);
    }
    const matches: string[] = [];
    for (const cat of EMOJI_CATEGORIES) {
      for (const item of cat.emojis) {
        if (item.keywords.includes(q) && !matches.includes(item.char)) {
          matches.push(item.char);
        }
      }
    }
    return matches;
  }, [activeCategory, searchQuery]);

  const textMuted = isDark ? 'text-slate-300' : 'text-slate-600';
  const inputBg = isDark
    ? 'bg-white/10 text-white placeholder:text-slate-400 border-white/10'
    : 'bg-black/5 text-slate-900 placeholder:text-slate-500 border-black/10';

  return (
    <div className="flex flex-col select-none" style={{ height: `${heightPx}px` }}>
      {/* Search bar */}
      <div className="px-2.5 pt-1.5 pb-1">
        <div className={`flex items-center gap-2 px-2.5 py-1.5 rounded-xl border ${inputBg}`}>
          <Search className="w-3.5 h-3.5 opacity-70 shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search emojis (e.g. coffee, heart, mountain)"
            className="w-full bg-transparent text-xs outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="text-[11px] opacity-75 hover:opacity-100 px-1"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Category grid */}
      <div
        key={searchQuery ? `search-${searchQuery}` : activeCategory}
        className="animate-panel-fade flex-1 overflow-y-auto scrollbar-thin px-2 py-1"
      >
        {!searchQuery && recentEmojis.length > 0 && (
          <div className="mb-2">
            <div className={`text-[10px] font-medium px-1.5 mb-1 ${textMuted}`}>
              Recently used
            </div>
            <div className="grid grid-cols-8 gap-0.5">
              {recentEmojis.slice(0, 8).map((emoji) => (
                <button
                  key={`recent-${emoji}`}
                  type="button"
                  onClick={() => onSelectEmoji(emoji)}
                  className="h-9 flex items-center justify-center text-xl rounded-lg hover:bg-black/10 dark:hover:bg-white/10 active:scale-90 transition-all duration-150"
                >
                  {emoji}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className={`text-[10px] font-medium px-1.5 mb-1 ${textMuted}`}>
          {searchQuery
            ? `Results (${filteredEmojis.length})`
            : EMOJI_CATEGORIES.find((c) => c.id === activeCategory)?.label}
        </div>

        {filteredEmojis.length === 0 ? (
          <div className={`py-8 text-center text-xs ${textMuted}`}>
            No matching emojis found
          </div>
        ) : (
          <div className="grid grid-cols-8 gap-0.5">
            {filteredEmojis.map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => onSelectEmoji(emoji)}
                className="h-9 flex items-center justify-center text-xl rounded-lg hover:bg-black/10 dark:hover:bg-white/10 active:scale-90 transition-all duration-150"
              >
                {emoji}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Bottom category bar + ABC / Backspace */}
      <div
        className={`flex items-center justify-between px-2 py-1.5 border-t ${
          isDark ? 'border-white/10' : 'border-black/10'
        }`}
      >
        <button
          type="button"
          onClick={onReturnToAlpha}
          className={`px-2.5 h-8 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-all duration-150 active:scale-95 ${
            isDark
              ? 'bg-white/12 text-white hover:bg-white/20'
              : 'bg-black/8 text-slate-900 hover:bg-black/15'
          }`}
        >
          ABC
        </button>

        <div className="flex items-center gap-0.5 overflow-x-auto scrollbar-none px-1">
          {EMOJI_CATEGORIES.map((cat) => {
            const active = !searchQuery && activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setActiveCategory(cat.id);
                }}
                title={cat.label}
                className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm transition-all duration-150 active:scale-90 ${
                  active
                    ? isDark
                      ? 'bg-white/20 scale-105'
                      : 'bg-black/12 scale-105'
                    : 'opacity-70 hover:opacity-100'
                }`}
              >
                {cat.icon}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onBackspace}
          aria-label="Backspace"
          className={`w-9 h-8 rounded-lg flex items-center justify-center transition-all duration-150 active:scale-90 ${
            isDark
              ? 'bg-white/12 text-white hover:bg-white/20'
              : 'bg-black/8 text-slate-900 hover:bg-black/15'
          }`}
        >
          <Delete className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
});
