import React, { useMemo, useState } from 'react';
import {
  Clipboard,
  Droplets,
  Mic,
  Moon,
  Palette,
  Pin,
  PinOff,
  Plus,
  RotateCcw,
  Sliders,
  Sparkles,
  Sun,
  Trash2,
  Type,
  X,
} from 'lucide-react';
import {
  AURA_THEME_PRESETS,
  TINT_PRESETS,
  WALLPAPER_PRESETS,
  WAVE_AURA_PRESETS,
  WAVE_CURVE_PRESETS,
} from '../data/presets';
import {
  ClipboardItem,
  KeyboardHeightOption,
  KeyboardSettings,
  KeycapShape,
  KeyFontWeight,
  KeyStyleMode,
  OneHandedMode,
  SettingsTab,
  ThemeMode,
  WhisperFlowMode,
} from '../types/keyboard';

interface SettingsInspectorProps {
  settings: KeyboardSettings;
  activeTab: SettingsTab;
  onChangeTab: (tab: SettingsTab) => void;
  clipboardItems: ClipboardItem[];
  onUpdateSettings: (patch: Partial<KeyboardSettings>) => void;
  onResetDefaults: () => void;
  onPasteClip: (text: string) => void;
  onAddClip: (text: string) => void;
  onTogglePinClip: (id: string) => void;
  onDeleteClip: (id: string) => void;
  onClearUnpinnedClips: () => void;
  onOpenKeyboard: () => void;
}

export const SettingsInspector: React.FC<SettingsInspectorProps> = React.memo(({
  settings,
  activeTab,
  onChangeTab,
  clipboardItems,
  onUpdateSettings,
  onResetDefaults,
  onPasteClip,
  onAddClip,
  onTogglePinClip,
  onDeleteClip,
  onClearUnpinnedClips,
  onOpenKeyboard,
}) => {
  const [newWord, setNewWord] = useState('');
  const [newClip, setNewClip] = useState('');
  const [failedThumbnails, setFailedThumbnails] = useState<Record<string, boolean>>({});

  const sortedDictionary = useMemo(
    () => [...settings.personalDictionary].sort((a, b) => a.localeCompare(b)),
    [settings.personalDictionary]
  );

  const sortedClips = useMemo(
    () =>
      [...clipboardItems].sort(
        (a, b) => Number(b.pinned) - Number(a.pinned) || b.createdAt - a.createdAt
      ),
    [clipboardItems]
  );

  const handleAddWord = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newWord.trim();
    if (!cleaned) return;
    if (!settings.personalDictionary.some((w) => w.toLowerCase() === cleaned.toLowerCase())) {
      onUpdateSettings({
        personalDictionary: [cleaned, ...settings.personalDictionary],
      });
    }
    setNewWord('');
  };

  const handleAddClip = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newClip.trim();
    if (!cleaned) return;
    onAddClip(cleaned);
    setNewClip('');
  };

  const previewDark =
    settings.themeMode === 'dark' ||
    (settings.themeMode === 'auto' &&
      (WALLPAPER_PRESETS.find((w) => w.id === settings.wallpaperId)?.recommendedDark ?? true));

  return (
    <section className="flex flex-col h-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl overflow-hidden shadow-sm">
      {/* Header & Section Tabs */}
      <div className="px-6 pt-5 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <h2 className="text-xl font-display font-semibold tracking-tight text-slate-900 dark:text-white">
              Keyboard Controls &amp; Gboard Settings
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Organized controls for frosted blur, keycap themes, motion waves, and typing intelligence.
            </p>
          </div>
          <button
            type="button"
            onClick={onResetDefaults}
            title="Restore all settings, themes, chat, and clipboard to factory defaults"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100/80 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 hover:bg-slate-200/70 dark:hover:bg-slate-700 transition-all duration-150 active:scale-95 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Restore All Defaults
          </button>
        </div>

        {/* Segmented Filter Tabs */}
        <div className="grid grid-cols-5 gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl">
          {(
            [
              { id: 'blur', label: 'Blur & Glass', icon: Droplets },
              { id: 'keycaps', label: 'Keycap Studio', icon: Palette },
              { id: 'preferences', label: 'Preferences', icon: Sliders },
              { id: 'correction', label: 'Correction', icon: Type },
              { id: 'clipboard', label: 'Clipboard', icon: Clipboard },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onChangeTab(tab.id)}
                className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium transition-all duration-150 active:scale-[0.98] whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable Tab Body */}
      <div className="flex-1 overflow-y-auto scrollbar-thin px-6 py-5">
        <div key={activeTab} className="animate-panel-fade space-y-6">
          {activeTab === 'blur' && (
            <>
              {/* 01. Backdrop & Glass Blur */}
              <div className="space-y-4">
                <SectionHeader
                  indexLabel="01"
                  title="Backdrop & Glass Blur"
                  subtitle="Control live frosted refraction and surface opacity"
                />

                <div className="flex items-center justify-between gap-4 pt-1">
                  <div>
                    <div className="text-sm font-medium text-slate-900 dark:text-white">
                      Live Window Blur
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      Toggle off to preview the solid opaque fallback surface
                    </div>
                  </div>
                  <Switch
                    checked={settings.blurEnabled}
                    onChange={(v) => onUpdateSettings({ blurEnabled: v })}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                  <RangeControl
                    label="Blur Radius"
                    valueLabel={`${settings.blurRadius}px`}
                    min={0}
                    max={40}
                    step={1}
                    value={settings.blurRadius}
                    disabled={!settings.blurEnabled}
                    onChange={(v) => onUpdateSettings({ blurRadius: v })}
                  />
                  <RangeControl
                    label="Backdrop Saturation"
                    valueLabel={`${settings.blurSaturation}%`}
                    min={100}
                    max={220}
                    step={5}
                    value={settings.blurSaturation}
                    disabled={!settings.blurEnabled}
                    onChange={(v) => onUpdateSettings({ blurSaturation: v })}
                  />
                  <RangeControl
                    label="Surface Tint Opacity"
                    valueLabel={`${Math.round(settings.tintOpacity * 100)}%`}
                    min={15}
                    max={92}
                    step={1}
                    value={Math.round(settings.tintOpacity * 100)}
                    onChange={(v) => onUpdateSettings({ tintOpacity: v / 100 })}
                  />
                  <RangeControl
                    label="Keycap Opacity"
                    valueLabel={`${Math.round(settings.keycapOpacity * 100)}%`}
                    min={15}
                    max={95}
                    step={1}
                    value={Math.round(settings.keycapOpacity * 100)}
                    onChange={(v) => onUpdateSettings({ keycapOpacity: v / 100 })}
                  />
                </div>
              </div>

              <hr className="border-slate-200 dark:border-slate-800" />

              {/* 02. Keycap & Surface Themes */}
              <div className="space-y-4">
                <SectionHeader
                  indexLabel="02"
                  title="Keycap & Surface Themes"
                  subtitle="Pair keycap glass tints, modifier shades, and edge silhouettes"
                />

                <div>
                  <div className="text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
                    Keyboard Surface Mode
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: 'light', label: 'Light Glass', icon: Sun },
                        { id: 'dark', label: 'Dark Glass', icon: Moon },
                        { id: 'auto', label: 'Match Wallpaper', icon: Sparkles },
                      ] as {
                        id: ThemeMode;
                        label: string;
                        icon: React.ComponentType<{ className?: string }>;
                      }[]
                    ).map((mode) => {
                      const Icon = mode.icon;
                      const active = settings.themeMode === mode.id;
                      return (
                        <button
                          key={mode.id}
                          type="button"
                          onClick={() => onUpdateSettings({ themeMode: mode.id })}
                          className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-medium border transition-all duration-150 active:scale-[0.98] whitespace-nowrap ${
                            active
                              ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 shadow-xs'
                              : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                          <span>{mode.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className="text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
                    Key Border Style
                  </div>
                  <div className="grid grid-cols-5 gap-1.5">
                    {(
                      [
                        { id: 'faded', label: 'Faded' },
                        { id: 'solid', label: 'Classic' },
                        { id: 'neon', label: 'Neon' },
                        { id: 'double', label: 'Double' },
                        { id: 'none', label: 'None' },
                      ] as { id: KeyStyleMode; label: string }[]
                    ).map((opt) => {
                      const active =
                        (settings.keyStyleMode ?? (settings.showKeyBorders ? 'solid' : 'none')) ===
                        opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            onUpdateSettings({
                              keyStyleMode: opt.id,
                              showKeyBorders: opt.id !== 'none',
                            })
                          }
                          className={`py-2 px-2 rounded-xl text-xs font-medium border transition-all duration-150 active:scale-[0.98] whitespace-nowrap ${
                            active
                              ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 shadow-xs'
                              : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
                    <span>Curated Keycap Palettes</span>
                    <span className="font-mono tabular-nums text-[11px] text-slate-400">
                      {TINT_PRESETS.length} themes
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {TINT_PRESETS.map((preset) => {
                      const active = settings.tintPreset === preset.id;
                      const swatchSurface = previewDark
                        ? preset.darkSurfaceRgb
                        : preset.lightSurfaceRgb;
                      const swatchKey = previewDark ? preset.darkKeyRgb : preset.lightKeyRgb;
                      const swatchMod = previewDark
                        ? preset.darkModifierRgb
                        : preset.lightModifierRgb;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => onUpdateSettings({ tintPreset: preset.id })}
                          className={`group flex flex-col gap-1.5 p-2.5 rounded-2xl border text-left transition-all duration-150 active:scale-[0.98] ${
                            active
                              ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/40 shadow-xs'
                              : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                          }`}
                        >
                          <div
                            className="w-full h-7 rounded-lg px-1.5 flex items-center gap-1 border border-black/10 dark:border-white/10"
                            style={{ backgroundColor: `rgb(${swatchSurface})` }}
                          >
                            <span
                              className="h-4 flex-1 rounded-[4px] border border-black/10 dark:border-white/15"
                              style={{ backgroundColor: `rgb(${swatchKey})` }}
                            />
                            <span
                              className="h-4 w-5 rounded-[4px] border border-black/10 dark:border-white/15"
                              style={{ backgroundColor: `rgb(${swatchMod})` }}
                            />
                            <span
                              className="h-4 w-4 rounded-[4px]"
                              style={{ backgroundColor: preset.accentHex }}
                            />
                          </div>
                          <div className="min-w-0">
                            <div
                              className={`text-xs font-semibold truncate ${
                                active
                                  ? 'text-blue-700 dark:text-blue-300'
                                  : 'text-slate-900 dark:text-white'
                              }`}
                            >
                              {preset.name}
                            </div>
                            <div className="text-[10.5px] text-slate-500 dark:text-slate-400 truncate">
                              {preset.subtitle}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <hr className="border-slate-200 dark:border-slate-800" />

              {/* 03. Wave, Aura & Motion */}
              <div className="space-y-4">
                <SectionHeader
                  indexLabel="03"
                  title="Wave, Aura & Motion"
                  subtitle="Customize AI keycap aura glow, colored press blur, and pixelated Caps waves"
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <RangeControl
                    label="AI Keycap Aura Glow"
                    valueLabel={`${settings.keycapAuraIntensity ?? 68}%`}
                    min={0}
                    max={100}
                    step={2}
                    value={settings.keycapAuraIntensity ?? 68}
                    onChange={(v) => onUpdateSettings({ keycapAuraIntensity: v })}
                  />
                  <RangeControl
                    label="Wave Blur Intensity"
                    valueLabel={`${settings.waveBlurIntensity}px`}
                    min={0}
                    max={32}
                    step={1}
                    value={settings.waveBlurIntensity}
                    onChange={(v) => onUpdateSettings({ waveBlurIntensity: v })}
                  />
                  <RangeControl
                    label="Wave Speed"
                    valueLabel={`${(settings.waveSpeedMs / 1000).toFixed(2)}s`}
                    min={600}
                    max={2200}
                    step={50}
                    value={settings.waveSpeedMs}
                    onChange={(v) => onUpdateSettings({ waveSpeedMs: v })}
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
                    <span>Aura Color &amp; Gradient</span>
                    <span className="font-mono tabular-nums text-[11px] text-slate-400">
                      {WAVE_AURA_PRESETS.length} gradients
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {WAVE_AURA_PRESETS.map((aura) => {
                      const active = settings.waveAuraColor === aura.id;
                      return (
                        <button
                          key={aura.id}
                          type="button"
                          onClick={() => onUpdateSettings({ waveAuraColor: aura.id })}
                          className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-medium transition-all duration-150 active:scale-[0.98] whitespace-nowrap ${
                            active
                              ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 shadow-xs'
                              : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                          }`}
                        >
                          <span
                            className="w-4 h-4 rounded-full shrink-0 border border-black/10 dark:border-white/15"
                            style={{
                              background: `linear-gradient(135deg, rgb(${aura.rgbPrimary}) 0%, rgb(${aura.rgbSecondary}) 52%, rgb(${aura.rgbTertiary}) 100%)`,
                            }}
                          />
                          <span className="truncate">{aura.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className="text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
                    Animation Curve
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    {WAVE_CURVE_PRESETS.map((curve) => {
                      const active = settings.waveCurve === curve.id;
                      return (
                        <button
                          key={curve.id}
                          type="button"
                          onClick={() => onUpdateSettings({ waveCurve: curve.id })}
                          className={`py-2 px-2 rounded-xl text-xs font-medium border transition-all duration-150 active:scale-[0.98] whitespace-nowrap ${
                            active
                              ? 'border-blue-600 bg-blue-600 text-white'
                              : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                          }`}
                        >
                          {curve.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <hr className="border-slate-200 dark:border-slate-800" />

              {/* 04. Chat Wallpapers */}
              <div className="space-y-3">
                <SectionHeader
                  indexLabel="04"
                  title="Chat Wallpapers"
                  subtitle="Switch the live backdrop refracting through the keyboard glass"
                />
                <div className="grid grid-cols-2 gap-3">
                  {WALLPAPER_PRESETS.map((wp) => {
                    const active = settings.wallpaperId === wp.id;
                    return (
                      <button
                        key={wp.id}
                        type="button"
                        onClick={() => onUpdateSettings({ wallpaperId: wp.id })}
                        className={`group flex items-center gap-3 p-2.5 rounded-2xl border text-left transition-all duration-150 active:scale-[0.98] ${
                          active
                            ? 'border-blue-600 bg-blue-50/60 dark:bg-blue-950/30'
                            : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                        }`}
                      >
                        <div
                          className="w-11 h-14 rounded-xl overflow-hidden shrink-0 border border-black/10"
                          style={{ background: wp.cssGradient }}
                        >
                          {wp.imageUrl && !failedThumbnails[wp.id] && (
                            <img
                              src={wp.imageUrl}
                              alt={wp.name}
                              referrerPolicy="no-referrer"
                              onError={() =>
                                setFailedThumbnails((prev) => ({ ...prev, [wp.id]: true }))
                              }
                              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                            />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                            {wp.name}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                            {wp.subtitle}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {activeTab === 'keycaps' && (
            <>
              {/* 01. Aura Theme Presets with Matching Color Palettes */}
              <div className="space-y-4">
                <SectionHeader
                  indexLabel="01"
                  title="Aura Theme Presets"
                  subtitle="One-click coordinated palettes pairing keycap shape, aura gradient, blur, and wallpaper"
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {AURA_THEME_PRESETS.map((preset) => {
                    const active = settings.activeAuraThemeId === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          onUpdateSettings({
                            activeAuraThemeId: preset.id,
                            tintPreset: preset.tintPreset,
                            waveAuraColor: preset.waveAuraColor,
                            themeMode: preset.themeMode,
                            wallpaperId: preset.wallpaperId,
                            keycapShape: preset.keycapShape,
                            keyStyleMode: preset.keyStyleMode,
                            showKeyBorders: preset.keyStyleMode !== 'none',
                            keyCornerRadiusPx: preset.keyCornerRadiusPx,
                            keycapDepthPx: preset.keycapDepthPx,
                            keycapBlurPx: preset.keycapBlurPx,
                            keycapSaturation: preset.keycapSaturation,
                            keycapAuraIntensity: preset.keycapAuraIntensity,
                            keycapGradientAngle: preset.keycapGradientAngle,
                            keyBorderWidthPx: preset.keyBorderWidthPx,
                            keyBorderOpacity: preset.keyBorderOpacity,
                            tintOpacity: preset.tintOpacity,
                            keycapOpacity: preset.keycapOpacity,
                            useCustomKeyColors: false,
                          });
                          onOpenKeyboard();
                        }}
                        className={`flex flex-col gap-2 p-3 rounded-2xl border text-left transition-all duration-150 active:scale-[0.985] ${
                          active
                            ? 'border-purple-500 bg-purple-50/70 dark:bg-purple-950/35 shadow-xs'
                            : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 w-full">
                          <span
                            className={`text-xs font-semibold truncate ${
                              active
                                ? 'text-purple-700 dark:text-purple-300'
                                : 'text-slate-900 dark:text-white'
                            }`}
                          >
                            {preset.name}
                          </span>
                          <div className="flex items-center gap-1 shrink-0">
                            {preset.paletteSwatches.map((hex, sIdx) => (
                              <span
                                key={`${preset.id}-sw-${sIdx}`}
                                className="w-3.5 h-3.5 rounded-full border border-black/15 dark:border-white/20"
                                style={{ backgroundColor: hex }}
                              />
                            ))}
                          </div>
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {preset.subtitle}
                        </div>
                        <div className="flex items-center gap-2 text-[10px] font-mono text-slate-500 dark:text-slate-400">
                          <span className="capitalize">{preset.keycapShape}</span>
                          <span aria-hidden="true">·</span>
                          <span className="capitalize">{preset.keyStyleMode} edge</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{preset.keycapBlurPx}px blur</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <hr className="border-slate-200 dark:border-slate-800" />

              {/* 02. Extreme Keycap Shape, Scale & Typography */}
              <div className="space-y-4">
                <SectionHeader
                  indexLabel="02"
                  title="Extreme Shape, Scale &amp; Depth"
                  subtitle="Sculpt every keycap silhouette, 3D skirt depth, scale, and legend typography"
                />

                <div>
                  <div className="text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
                    Keycap Silhouette
                  </div>
                  <div className="grid grid-cols-5 gap-1.5">
                    {(
                      [
                        { id: 'rounded', label: 'Rounded' },
                        { id: 'squircle', label: 'Squircle' },
                        { id: 'pill', label: 'Pill' },
                        { id: 'chamfer', label: 'Chamfer' },
                        { id: 'flat', label: 'Flat' },
                      ] as { id: KeycapShape; label: string }[]
                    ).map((shape) => {
                      const active = (settings.keycapShape ?? 'rounded') === shape.id;
                      return (
                        <button
                          key={shape.id}
                          type="button"
                          onClick={() => {
                            onUpdateSettings({
                              keycapShape: shape.id,
                              activeAuraThemeId: undefined,
                            });
                            onOpenKeyboard();
                          }}
                          className={`py-2 px-2 rounded-xl text-xs font-medium border transition-all duration-150 active:scale-95 whitespace-nowrap ${
                            active
                              ? 'border-blue-600 bg-blue-600 text-white'
                              : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                          }`}
                        >
                          {shape.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <RangeControl
                    label="Corner Radius"
                    valueLabel={`${settings.keyCornerRadiusPx ?? 8}px`}
                    min={0}
                    max={24}
                    step={1}
                    value={settings.keyCornerRadiusPx ?? 8}
                    disabled={settings.keycapShape === 'pill' || settings.keycapShape === 'flat'}
                    onChange={(v) =>
                      onUpdateSettings({ keyCornerRadiusPx: v, activeAuraThemeId: undefined })
                    }
                  />
                  <RangeControl
                    label="3D Skirt Depth"
                    valueLabel={`${settings.keycapDepthPx ?? 2}px`}
                    min={0}
                    max={8}
                    step={1}
                    value={settings.keycapDepthPx ?? 2}
                    onChange={(v) =>
                      onUpdateSettings({ keycapDepthPx: v, activeAuraThemeId: undefined })
                    }
                  />
                  <RangeControl
                    label="Keycap Scale"
                    valueLabel={`${Math.round((settings.keycapScale ?? 1) * 100)}%`}
                    min={78}
                    max={112}
                    step={1}
                    value={Math.round((settings.keycapScale ?? 1) * 100)}
                    onChange={(v) =>
                      onUpdateSettings({ keycapScale: v / 100, activeAuraThemeId: undefined })
                    }
                  />
                  <RangeControl
                    label="Legend Font Size"
                    valueLabel={`${Math.round((settings.keyFontScale ?? 1) * 100)}%`}
                    min={75}
                    max={135}
                    step={5}
                    value={Math.round((settings.keyFontScale ?? 1) * 100)}
                    onChange={(v) => onUpdateSettings({ keyFontScale: v / 100 })}
                  />
                </div>

                <div>
                  <div className="text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
                    Legend Font Weight
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: 'light', label: 'Light' },
                        { id: 'medium', label: 'Medium' },
                        { id: 'bold', label: 'Bold' },
                      ] as { id: KeyFontWeight; label: string }[]
                    ).map((fw) => (
                      <button
                        key={fw.id}
                        type="button"
                        onClick={() => onUpdateSettings({ keyFontWeight: fw.id })}
                        className={`py-2 px-3 rounded-xl text-xs font-medium border transition-all duration-150 active:scale-95 whitespace-nowrap ${
                          (settings.keyFontWeight ?? 'medium') === fw.id
                            ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300'
                            : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                        }`}
                      >
                        {fw.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <hr className="border-slate-200 dark:border-slate-800" />

              {/* 03. Extreme Borders & Rim Lighting */}
              <div className="space-y-4">
                <SectionHeader
                  indexLabel="03"
                  title="Extreme Borders &amp; Rim Lighting"
                  subtitle="Tune glowing neon rims, double-edge frames, faded edges, thickness, and opacity"
                />

                <div className="grid grid-cols-5 gap-1.5">
                  {(
                    [
                      { id: 'faded', label: 'Faded' },
                      { id: 'solid', label: 'Classic' },
                      { id: 'neon', label: 'Neon Aura' },
                      { id: 'double', label: 'Double' },
                      { id: 'none', label: 'None' },
                    ] as { id: KeyStyleMode; label: string }[]
                  ).map((opt) => {
                    const active =
                      (settings.keyStyleMode ?? (settings.showKeyBorders ? 'solid' : 'none')) ===
                      opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          onUpdateSettings({
                            keyStyleMode: opt.id,
                            showKeyBorders: opt.id !== 'none',
                            activeAuraThemeId: undefined,
                          })
                        }
                        className={`py-2 px-2 rounded-xl text-xs font-medium border transition-all duration-150 active:scale-95 whitespace-nowrap ${
                          active
                            ? 'border-blue-600 bg-blue-600 text-white'
                            : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <RangeControl
                    label="Border Thickness"
                    valueLabel={`${(settings.keyBorderWidthPx ?? 1).toFixed(1)}px`}
                    min={0.5}
                    max={3.5}
                    step={0.5}
                    value={settings.keyBorderWidthPx ?? 1}
                    disabled={settings.keyStyleMode === 'none'}
                    onChange={(v) =>
                      onUpdateSettings({ keyBorderWidthPx: v, activeAuraThemeId: undefined })
                    }
                  />
                  <RangeControl
                    label="Border Opacity"
                    valueLabel={`${Math.round((settings.keyBorderOpacity ?? 0.34) * 100)}%`}
                    min={5}
                    max={100}
                    step={1}
                    value={Math.round((settings.keyBorderOpacity ?? 0.34) * 100)}
                    disabled={settings.keyStyleMode === 'none'}
                    onChange={(v) =>
                      onUpdateSettings({ keyBorderOpacity: v / 100, activeAuraThemeId: undefined })
                    }
                  />
                </div>
              </div>

              <hr className="border-slate-200 dark:border-slate-800" />

              {/* 04. Per-Key Blur, Aura Angle & Custom Color Overrides */}
              <div className="space-y-4">
                <SectionHeader
                  indexLabel="04"
                  title="Per-Keycap Blur, Aura &amp; Custom Colors"
                  subtitle="Layer crystal blur directly inside each keycap and override exact RGB colors"
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <RangeControl
                    label="Per-Keycap Blur"
                    valueLabel={`${settings.keycapBlurPx ?? 8}px`}
                    min={0}
                    max={28}
                    step={1}
                    value={settings.keycapBlurPx ?? 8}
                    disabled={!settings.blurEnabled}
                    onChange={(v) =>
                      onUpdateSettings({ keycapBlurPx: v, activeAuraThemeId: undefined })
                    }
                  />
                  <RangeControl
                    label="Keycap Glass Saturation"
                    valueLabel={`${settings.keycapSaturation ?? 160}%`}
                    min={100}
                    max={240}
                    step={5}
                    value={settings.keycapSaturation ?? 160}
                    disabled={!settings.blurEnabled}
                    onChange={(v) =>
                      onUpdateSettings({ keycapSaturation: v, activeAuraThemeId: undefined })
                    }
                  />
                  <RangeControl
                    label="AI Aura Gradient Angle"
                    valueLabel={`${settings.keycapGradientAngle ?? 135}°`}
                    min={0}
                    max={360}
                    step={5}
                    value={settings.keycapGradientAngle ?? 135}
                    onChange={(v) =>
                      onUpdateSettings({ keycapGradientAngle: v, activeAuraThemeId: undefined })
                    }
                  />
                  <RangeControl
                    label="AI Keycap Aura Glow"
                    valueLabel={`${settings.keycapAuraIntensity ?? 68}%`}
                    min={0}
                    max={100}
                    step={2}
                    value={settings.keycapAuraIntensity ?? 68}
                    onChange={(v) =>
                      onUpdateSettings({ keycapAuraIntensity: v, activeAuraThemeId: undefined })
                    }
                  />
                </div>

                <div className="pt-2 space-y-3">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <div className="text-sm font-medium text-slate-900 dark:text-white">
                        Custom Keycap Color Override
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        Manually pick exact colors for letters, modifiers, and Send accent
                      </div>
                    </div>
                    <Switch
                      checked={Boolean(settings.useCustomKeyColors)}
                      onChange={(v) =>
                        onUpdateSettings({
                          useCustomKeyColors: v,
                          activeAuraThemeId: undefined,
                        })
                      }
                    />
                  </div>

                  {settings.useCustomKeyColors && (
                    <div className="grid grid-cols-3 gap-3 pt-1">
                      <ColorPickerCard
                        label="Alpha Keys"
                        hex={settings.customKeyHex ?? '#ffffff'}
                        onChange={(hex) => onUpdateSettings({ customKeyHex: hex })}
                      />
                      <ColorPickerCard
                        label="Modifiers"
                        hex={settings.customModifierHex ?? '#dbe4f5'}
                        onChange={(hex) => onUpdateSettings({ customModifierHex: hex })}
                      />
                      <ColorPickerCard
                        label="Accent / Send"
                        hex={settings.customAccentHex ?? '#2563eb'}
                        onChange={(hex) => onUpdateSettings({ customAccentHex: hex })}
                      />
                    </div>
                  )}
                </div>
              </div>
            </>
          )}

          {activeTab === 'preferences' && (
            <>
              {/* 01. Layout & Ergonomics */}
              <div className="space-y-4">
                <SectionHeader
                  indexLabel="01"
                  title="Layout & Ergonomics"
                  subtitle="Adjust keyboard height, reachability, and row visibility"
                />

                <SettingRow
                  title="Number row"
                  description="Always show a dedicated 1–0 row above QWERTY letters"
                  checked={settings.showNumberRow}
                  onChange={(v) => {
                    onUpdateSettings({ showNumberRow: v });
                    onOpenKeyboard();
                  }}
                />

                <div>
                  <div className="text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
                    Keyboard Height Preset
                  </div>
                  <div className="grid grid-cols-5 gap-1.5">
                    {(
                      [
                        { id: 'short', label: 'Short', alphaH: 37, bottomH: 38 },
                        { id: 'mid-short', label: 'Mid-short', alphaH: 41, bottomH: 42 },
                        { id: 'normal', label: 'Normal', alphaH: 45, bottomH: 46 },
                        { id: 'mid-tall', label: 'Mid-tall', alphaH: 49, bottomH: 50 },
                        { id: 'tall', label: 'Tall', alphaH: 53, bottomH: 54 },
                      ] as {
                        id: KeyboardHeightOption;
                        label: string;
                        alphaH: number;
                        bottomH: number;
                      }[]
                    ).map((h) => (
                      <button
                        key={h.id}
                        type="button"
                        onClick={() => {
                          onUpdateSettings({
                            keyboardHeight: h.id,
                            alphaKeyHeightPx: h.alphaH,
                            bottomRowHeightPx: h.bottomH,
                          });
                          onOpenKeyboard();
                        }}
                        className={`py-2 px-1.5 rounded-xl text-xs font-medium border transition-all duration-150 active:scale-95 whitespace-nowrap ${
                          settings.keyboardHeight === h.id
                            ? 'border-blue-600 bg-blue-600 text-white'
                            : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                        }`}
                      >
                        {h.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Separate Geometry: Standard / Other Keys */}
                <div className="pt-1 space-y-3">
                  <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    Other Keys (Letters, Numbers &amp; Symbols)
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <RangeControl
                      label="Key Height"
                      valueLabel={`${settings.alphaKeyHeightPx ?? 45}px`}
                      min={34}
                      max={58}
                      step={1}
                      value={settings.alphaKeyHeightPx ?? 45}
                      onChange={(v) => {
                        onUpdateSettings({ alphaKeyHeightPx: v });
                        onOpenKeyboard();
                      }}
                    />
                    <RangeControl
                      label="Key Spacing"
                      valueLabel={`${settings.alphaKeyGapPx ?? 4}px`}
                      min={1}
                      max={10}
                      step={1}
                      value={settings.alphaKeyGapPx ?? 4}
                      onChange={(v) => {
                        onUpdateSettings({ alphaKeyGapPx: v });
                        onOpenKeyboard();
                      }}
                    />
                    <RangeControl
                      label="Corner Radius"
                      valueLabel={`${settings.keyCornerRadiusPx ?? 8}px`}
                      min={3}
                      max={16}
                      step={1}
                      value={settings.keyCornerRadiusPx ?? 8}
                      onChange={(v) => {
                        onUpdateSettings({ keyCornerRadiusPx: v });
                        onOpenKeyboard();
                      }}
                    />
                  </div>
                </div>

                {/* Separate Geometry: Bottom Row (Space, Emoji & Edge Keys) */}
                <div className="pt-1 space-y-3">
                  <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    Bottom Row (Space, Emoji &amp; Utility Keys)
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <RangeControl
                      label="Bottom Row Height"
                      valueLabel={`${settings.bottomRowHeightPx ?? 46}px`}
                      min={34}
                      max={62}
                      step={1}
                      value={settings.bottomRowHeightPx ?? 46}
                      onChange={(v) => {
                        onUpdateSettings({ bottomRowHeightPx: v });
                        onOpenKeyboard();
                      }}
                    />
                    <RangeControl
                      label="Bottom Row Spacing"
                      valueLabel={`${settings.bottomRowGapPx ?? 5}px`}
                      min={1}
                      max={12}
                      step={1}
                      value={settings.bottomRowGapPx ?? 5}
                      onChange={(v) => {
                        onUpdateSettings({ bottomRowGapPx: v });
                        onOpenKeyboard();
                      }}
                    />
                    <RangeControl
                      label="Spacebar Width"
                      valueLabel={`${(settings.spacebarWidthWeight ?? 4.1).toFixed(1)}×`}
                      min={2.6}
                      max={6.2}
                      step={0.1}
                      value={settings.spacebarWidthWeight ?? 4.1}
                      onChange={(v) => {
                        onUpdateSettings({ spacebarWidthWeight: v });
                        onOpenKeyboard();
                      }}
                    />
                    <RangeControl
                      label="Emoji Key Width"
                      valueLabel={`${(settings.emojiKeyWidthWeight ?? 1.0).toFixed(2)}×`}
                      min={0.7}
                      max={1.8}
                      step={0.05}
                      value={settings.emojiKeyWidthWeight ?? 1.0}
                      onChange={(v) => {
                        onUpdateSettings({ emojiKeyWidthWeight: v });
                        onOpenKeyboard();
                      }}
                    />
                    <RangeControl
                      label="Edge Keys (?123 / Send)"
                      valueLabel={`${(settings.bottomUtilityWidthWeight ?? 1.15).toFixed(2)}×`}
                      min={0.7}
                      max={1.9}
                      step={0.05}
                      value={settings.bottomUtilityWidthWeight ?? 1.15}
                      onChange={(v) => {
                        onUpdateSettings({ bottomUtilityWidthWeight: v });
                        onOpenKeyboard();
                      }}
                    />
                  </div>
                </div>

                <div>
                  <div className="text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
                    One-Handed Mode
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: 'off', label: 'Standard' },
                        { id: 'left', label: 'Left-Handed' },
                        { id: 'right', label: 'Right-Handed' },
                      ] as { id: OneHandedMode; label: string }[]
                    ).map((mode) => (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() => {
                          onUpdateSettings({ oneHandedMode: mode.id });
                          onOpenKeyboard();
                        }}
                        className={`py-2 px-3 rounded-xl text-xs font-medium border transition-all duration-150 active:scale-[0.98] whitespace-nowrap ${
                          settings.oneHandedMode === mode.id
                            ? 'border-blue-600 bg-blue-600 text-white'
                            : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                        }`}
                      >
                        {mode.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <hr className="border-slate-200 dark:border-slate-800" />

              {/* 02. Touch, Sound & Haptics (Alphabetical) */}
              <div className="space-y-4">
                <SectionHeader
                  indexLabel="02"
                  title="Touch, Sound & Haptics"
                  subtitle="Sorted alphabetically for quick key-response tuning"
                />

                <div className="space-y-4">
                  <SettingRow
                    title="Haptic feedback on keypress"
                    description="Trigger short vibration pulses on supported touch devices"
                    checked={settings.hapticFeedback}
                    onChange={(v) => onUpdateSettings({ hapticFeedback: v })}
                  />
                  <SettingRow
                    title="Popup on keypress"
                    description="Display an enlarged character bubble above keys while typing"
                    checked={settings.popupOnKeypress}
                    onChange={(v) => onUpdateSettings({ popupOnKeypress: v })}
                  />
                  <SettingRow
                    title="Sound on keypress"
                    description="Play subtle Web Audio tactile clicks on every tap"
                    checked={settings.soundOnKeypress}
                    onChange={(v) => onUpdateSettings({ soundOnKeypress: v })}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                  <RangeControl
                    label="Key Long-Press Delay"
                    valueLabel={`${settings.longPressDelayMs}ms`}
                    min={200}
                    max={600}
                    step={20}
                    value={settings.longPressDelayMs}
                    onChange={(v) => onUpdateSettings({ longPressDelayMs: v })}
                  />
                  <RangeControl
                    label="Keypress Sound Volume"
                    valueLabel={`${settings.soundVolume}%`}
                    min={0}
                    max={100}
                    step={5}
                    value={settings.soundVolume}
                    disabled={!settings.soundOnKeypress}
                    onChange={(v) => onUpdateSettings({ soundVolume: v })}
                  />
                </div>
              </div>
            </>
          )}

          {activeTab === 'correction' && (
            <>
              {/* 01. Typing Intelligence (Alphabetical) */}
              <div className="space-y-4">
                <SectionHeader
                  indexLabel="01"
                  title="Typing Intelligence"
                  subtitle="Sorted alphabetically across prediction and autocorrect rules"
                />
                <SettingRow
                  title="Auto-capitalization"
                  description="Capitalize the first word of every new message and sentence"
                  checked={settings.autoCapitalize}
                  onChange={(v) => onUpdateSettings({ autoCapitalize: v })}
                />
                <SettingRow
                  title="Auto-correction"
                  description="Automatically fix typos like 'teh' or 'recieve' when pressing Space"
                  checked={settings.autoCorrect}
                  onChange={(v) => onUpdateSettings({ autoCorrect: v })}
                />
                <SettingRow
                  title="Block offensive words"
                  description="Exclude flagged profanity from predictive suggestions"
                  checked={settings.blockOffensiveWords}
                  onChange={(v) => onUpdateSettings({ blockOffensiveWords: v })}
                />
                <SettingRow
                  title="Double-space period"
                  description="Double-tapping Space inserts a period followed by a space"
                  checked={settings.doubleSpacePeriod}
                  onChange={(v) => onUpdateSettings({ doubleSpacePeriod: v })}
                />
                <SettingRow
                  title="Show suggestion strip"
                  description="Display predictive next-word and prefix completions above keys"
                  checked={settings.showSuggestions}
                  onChange={(v) => onUpdateSettings({ showSuggestions: v })}
                />
              </div>

              <hr className="border-slate-200 dark:border-slate-800" />

              {/* 02. Personal Dictionary (Sorted A–Z) */}
              <div className="space-y-3">
                <SectionHeader
                  indexLabel="02"
                  title="Personal Dictionary"
                  subtitle="Sorted alphabetically; custom terms appear immediately in suggestions"
                />

                <form onSubmit={handleAddWord} className="flex gap-2">
                  <input
                    type="text"
                    value={newWord}
                    onChange={(e) => setNewWord(e.target.value)}
                    placeholder="Add word or name (e.g. BlurSample)"
                    className="flex-1 px-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white outline-none focus:border-blue-500 transition-colors"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-medium hover:bg-blue-700 transition-all duration-150 active:scale-95 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add word
                  </button>
                </form>

                <div className="flex flex-wrap gap-2">
                  {sortedDictionary.map((word) => (
                    <span
                      key={word}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition-colors"
                    >
                      <span>{word}</span>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateSettings({
                            personalDictionary: settings.personalDictionary.filter(
                              (w) => w !== word
                            ),
                          })
                        }
                        aria-label={`Remove ${word}`}
                        className="text-slate-400 hover:text-slate-700 dark:hover:text-white transition-colors"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
              {/* 03. Nād (नाद) AI Speech Engine */}
              <hr className="border-slate-200 dark:border-slate-800" />
              <div className="space-y-3">
                <SectionHeader
                  indexLabel="03"
                  title="Nād (नाद) AI Speech Engine"
                  subtitle="Configure how Nād transcribes and refines spoken dictation into clean text"
                />
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      {
                        id: 'clean',
                        label: 'Clean AI',
                        desc: 'Removes fillers, fixes punctuation & self-corrections',
                      },
                      {
                        id: 'concise',
                        label: 'Concise',
                        desc: 'Tightens phrasing into crisp, ready-to-send sentences',
                      },
                      {
                        id: 'verbatim',
                        label: 'Verbatim',
                        desc: 'Direct word-for-word speech transcription',
                      },
                    ] as { id: WhisperFlowMode; label: string; desc: string }[]
                  ).map((opt) => {
                    const active = (settings.whisperflowMode ?? 'clean') === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onUpdateSettings({ whisperflowMode: opt.id })}
                        className={`flex flex-col gap-1 p-3 rounded-2xl border text-left transition-all duration-150 active:scale-[0.98] ${
                          active
                            ? 'border-purple-500 bg-purple-50/70 dark:bg-purple-950/35'
                            : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                        }`}
                      >
                        <div className="flex items-center gap-1.5">
                          <Mic
                            className={`w-3.5 h-3.5 ${
                              active ? 'text-purple-600 dark:text-purple-300' : 'text-slate-400'
                            }`}
                          />
                          <span
                            className={`text-xs font-semibold ${
                              active
                                ? 'text-purple-700 dark:text-purple-300'
                                : 'text-slate-900 dark:text-white'
                            }`}
                          >
                            {opt.label}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                          {opt.desc}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {activeTab === 'clipboard' && (
            <>
              {/* 01. Clipboard Controls */}
              <div className="space-y-4">
                <SectionHeader
                  indexLabel="01"
                  title="Clipboard Controls"
                  subtitle="Manage history recording and save quick reusable snippets"
                />

                <div className="flex items-center justify-between gap-4">
                  <div>
                    <div className="text-sm font-medium text-slate-900 dark:text-white">
                      Clipboard History
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      Save copied chat bubbles and reusable snippets inside the keyboard
                    </div>
                  </div>
                  <Switch
                    checked={settings.clipboardEnabled}
                    onChange={(v) => onUpdateSettings({ clipboardEnabled: v })}
                  />
                </div>

                <form onSubmit={handleAddClip} className="flex gap-2">
                  <input
                    type="text"
                    value={newClip}
                    onChange={(e) => setNewClip(e.target.value)}
                    placeholder="Save a new clipboard snippet..."
                    className="flex-1 px-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white outline-none focus:border-blue-500 transition-colors"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-medium hover:bg-blue-700 transition-all duration-150 active:scale-95 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Save clip
                  </button>
                </form>
              </div>

              <hr className="border-slate-200 dark:border-slate-800" />

              {/* 02. Saved Snippets (Pinned first, then newest) */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <SectionHeader
                    indexLabel="02"
                    title="Saved Snippets"
                    subtitle="Pinned clips stay at the top; click any snippet to insert"
                  />
                  {sortedClips.some((i) => !i.pinned) && (
                    <button
                      type="button"
                      onClick={onClearUnpinnedClips}
                      className="text-xs font-medium text-rose-600 hover:text-rose-700 dark:text-rose-400 whitespace-nowrap shrink-0"
                    >
                      Clear unpinned
                    </button>
                  )}
                </div>

                <div className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                  {sortedClips.length} saved snippets
                </div>

                <div className="space-y-2">
                  {sortedClips.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-start justify-between gap-3 p-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 transition-colors hover:bg-slate-100/70 dark:hover:bg-slate-800/60"
                    >
                      <button
                        type="button"
                        onClick={() => onPasteClip(item.text)}
                        className="flex-1 text-left text-xs text-slate-800 dark:text-slate-200 leading-relaxed hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                        title="Click to insert into chat composer"
                      >
                        {item.text}
                      </button>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => onTogglePinClip(item.id)}
                          aria-label={item.pinned ? 'Unpin' : 'Pin'}
                          className={`p-1.5 rounded-lg transition-all duration-150 active:scale-90 ${
                            item.pinned
                              ? 'text-blue-600 bg-blue-50 dark:bg-blue-950/60'
                              : 'text-slate-400 hover:text-slate-700 dark:hover:text-white'
                          }`}
                        >
                          {item.pinned ? (
                            <PinOff className="w-3.5 h-3.5" />
                          ) : (
                            <Pin className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteClip(item.id)}
                          aria-label="Delete"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 transition-all duration-150 active:scale-90"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
});

interface SectionHeaderProps {
  indexLabel: string;
  title: string;
  subtitle: string;
}

const SectionHeader: React.FC<SectionHeaderProps> = ({ indexLabel, title, subtitle }) => (
  <div className="flex items-baseline gap-2">
    <span className="font-mono text-[11px] font-semibold text-blue-600 dark:text-blue-400 tabular-nums shrink-0">
      {indexLabel}
    </span>
    <div>
      <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{title}</h3>
      <p className="text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>
    </div>
  </div>
);

interface SettingRowProps {
  title: string;
  description: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}

const SettingRow: React.FC<SettingRowProps> = ({ title, description, checked, onChange }) => (
  <div className="flex items-center justify-between gap-4">
    <div>
      <div className="text-sm font-medium text-slate-900 dark:text-white">{title}</div>
      <div className="text-xs text-slate-500 dark:text-slate-400">{description}</div>
    </div>
    <Switch checked={checked} onChange={onChange} />
  </div>
);

interface SwitchProps {
  checked: boolean;
  onChange: (value: boolean) => void;
}

const Switch: React.FC<SwitchProps> = ({ checked, onChange }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    onClick={() => onChange(!checked)}
    className={`relative w-10 h-6 rounded-full transition-colors duration-200 shrink-0 ${
      checked ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-700'
    }`}
  >
    <span
      className={`block w-4 h-4 rounded-full bg-white shadow-sm transition-transform duration-200 ease-[cubic-bezier(0.34,1.45,0.64,1)] ${
        checked ? 'translate-x-5' : 'translate-x-1'
      }`}
    />
  </button>
);

interface RangeControlProps {
  label: string;
  valueLabel: string;
  min: number;
  max: number;
  step: number;
  value: number;
  disabled?: boolean;
  onChange: (value: number) => void;
}

const RangeControl: React.FC<RangeControlProps> = ({
  label,
  valueLabel,
  min,
  max,
  step,
  value,
  disabled,
  onChange,
}) => (
  <div className={disabled ? 'opacity-45 pointer-events-none transition-opacity' : 'transition-opacity'}>
    <div className="flex items-center justify-between text-xs mb-1.5">
      <span className="font-medium text-slate-700 dark:text-slate-300">{label}</span>
      <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
        {valueLabel}
      </span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="w-full accent-blue-600 h-1.5 rounded-lg cursor-pointer"
    />
  </div>
);

interface ColorPickerCardProps {
  label: string;
  hex: string;
  onChange: (hex: string) => void;
}

const ColorPickerCard: React.FC<ColorPickerCardProps> = ({ label, hex, onChange }) => (
  <label className="flex items-center gap-2.5 p-2.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 cursor-pointer hover:border-blue-500 transition-colors">
    <input
      type="color"
      value={hex}
      onChange={(e) => onChange(e.target.value)}
      className="w-8 h-8 rounded-lg border-0 bg-transparent p-0 cursor-pointer shrink-0"
    />
    <div className="min-w-0">
      <div className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
        {label}
      </div>
      <div className="text-[10.5px] font-mono uppercase text-slate-500 dark:text-slate-400">
        {hex}
      </div>
    </div>
  </label>
);
