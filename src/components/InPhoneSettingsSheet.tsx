import React, { useMemo, useState } from 'react';
import { ArrowLeft, Plus, RotateCcw, X } from 'lucide-react';
import {
  AURA_THEME_PRESETS,
  TINT_PRESETS,
  WALLPAPER_PRESETS,
  WAVE_AURA_PRESETS,
  WAVE_CURVE_PRESETS,
} from '../data/presets';
import {
  KeyboardHeightOption,
  KeyboardSettings,
  KeycapShape,
  KeyStyleMode,
  OneHandedMode,
  WhisperFlowMode,
} from '../types/keyboard';

interface InPhoneSettingsSheetProps {
  isDark: boolean;
  settings: KeyboardSettings;
  onUpdateSettings: (patch: Partial<KeyboardSettings>) => void;
  onResetDefaults: () => void;
  onClose: () => void;
}

export const InPhoneSettingsSheet: React.FC<InPhoneSettingsSheetProps> = ({
  isDark,
  settings,
  onUpdateSettings,
  onResetDefaults,
  onClose,
}) => {
  const [section, setSection] = useState<'blur' | 'keycaps' | 'prefs' | 'correction'>('blur');
  const [newWord, setNewWord] = useState('');

  const textMain = isDark ? 'text-white' : 'text-slate-900';
  const textMuted = isDark ? 'text-slate-300' : 'text-slate-600';
  const divider = isDark ? 'border-white/10' : 'border-black/10';

  const sortedDictionary = useMemo(
    () => [...settings.personalDictionary].sort((a, b) => a.localeCompare(b)),
    [settings.personalDictionary]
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

  return (
    <div className="flex flex-col h-[310px] select-none">
      {/* Header */}
      <div className={`flex items-center justify-between px-3 py-2 border-b ${divider}`}>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onClose}
            aria-label="Back to keyboard"
            className={`w-7 h-7 rounded-lg flex items-center justify-center transition-all duration-150 active:scale-90 ${
              isDark ? 'hover:bg-white/10 text-white' : 'hover:bg-black/8 text-slate-900'
            }`}
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <span className={`text-xs font-semibold ${textMain}`}>Keyboard Settings</span>
        </div>

        <button
          type="button"
          onClick={onResetDefaults}
          title="Restore all settings, presets, chat, and clipboard to defaults"
          className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium transition-all duration-150 active:scale-95 whitespace-nowrap shrink-0 ${
            isDark ? 'text-slate-200 bg-white/8 hover:bg-white/15' : 'text-slate-700 bg-black/5 hover:bg-black/10'
          }`}
        >
          <RotateCcw className="w-3 h-3" />
          Restore All
        </button>
      </div>

      {/* Category tabs */}
      <div className={`flex items-center gap-1 px-2.5 py-1.5 border-b ${divider}`}>
        {(
          [
            { id: 'blur', label: 'Blur' },
            { id: 'keycaps', label: 'Keycaps' },
            { id: 'prefs', label: 'Prefs' },
            { id: 'correction', label: 'Rules' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSection(tab.id)}
            className={`flex-1 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap transition-all duration-150 active:scale-95 ${
              section === tab.id
                ? 'bg-blue-600 text-white shadow-xs'
                : isDark
                ? 'text-slate-300 hover:bg-white/10'
                : 'text-slate-700 hover:bg-black/8'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Scrollable controls */}
      <div className="flex-1 overflow-y-auto scrollbar-thin px-3 py-2.5 text-xs">
        <div key={section} className="animate-panel-fade space-y-3.5">
          {section === 'blur' && (
            <>
              <div className="space-y-2.5">
                <MiniSectionHeader index="01" title="Glass & Blur" isDark={isDark} />
                <ToggleRow
                  label="Window blur"
                  sublabel="Opaque fallback when off"
                  checked={settings.blurEnabled}
                  onChange={(v) => onUpdateSettings({ blurEnabled: v })}
                  isDark={isDark}
                />
                <SliderRow
                  label="Blur radius"
                  valueDisplay={`${settings.blurRadius}px`}
                  min={0}
                  max={40}
                  step={1}
                  value={settings.blurRadius}
                  disabled={!settings.blurEnabled}
                  onChange={(v) => onUpdateSettings({ blurRadius: v })}
                  isDark={isDark}
                />
                <SliderRow
                  label="Surface tint"
                  valueDisplay={`${Math.round(settings.tintOpacity * 100)}%`}
                  min={15}
                  max={92}
                  step={1}
                  value={Math.round(settings.tintOpacity * 100)}
                  onChange={(v) => onUpdateSettings({ tintOpacity: v / 100 })}
                  isDark={isDark}
                />
                <SliderRow
                  label="Keycap opacity"
                  valueDisplay={`${Math.round(settings.keycapOpacity * 100)}%`}
                  min={15}
                  max={95}
                  step={1}
                  value={Math.round(settings.keycapOpacity * 100)}
                  onChange={(v) => onUpdateSettings({ keycapOpacity: v / 100 })}
                  isDark={isDark}
                />
              </div>

              <div className={`pt-2 border-t ${divider} space-y-2.5`}>
                <MiniSectionHeader index="02" title="Keycap Themes" isDark={isDark} />
                <div>
                  <div className={`text-[11px] font-medium mb-1.5 ${textMuted}`}>
                    Key border style
                  </div>
                  <div className="grid grid-cols-5 gap-1">
                    {(
                      [
                        { id: 'faded', label: 'Faded' },
                        { id: 'solid', label: 'Solid' },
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
                          className={`py-1.5 rounded-lg text-[10.5px] font-medium border transition-all duration-150 active:scale-95 ${
                            active
                              ? 'border-blue-500 bg-blue-600/20 text-blue-600 dark:text-blue-300'
                              : isDark
                              ? 'border-white/10 text-slate-200 hover:bg-white/10'
                              : 'border-black/10 text-slate-800 hover:bg-black/5'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className={`text-[11px] font-medium mb-1.5 ${textMuted}`}>
                    Keycap &amp; glass palettes ({TINT_PRESETS.length})
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {TINT_PRESETS.map((preset) => {
                      const active = settings.tintPreset === preset.id;
                      const keySwatch = isDark ? preset.darkKeyRgb : preset.lightKeyRgb;
                      const modSwatch = isDark ? preset.darkModifierRgb : preset.lightModifierRgb;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => onUpdateSettings({ tintPreset: preset.id })}
                          className={`flex flex-col gap-1 px-2 py-1.5 rounded-lg text-[10.5px] font-medium border text-left transition-all duration-150 active:scale-95 ${
                            active
                              ? 'border-blue-500 bg-blue-600/20 text-blue-600 dark:text-blue-300'
                              : isDark
                              ? 'border-white/10 text-slate-200 hover:bg-white/10'
                              : 'border-black/10 text-slate-800 hover:bg-black/5'
                          }`}
                        >
                          <div className="flex items-center gap-1 w-full">
                            <span
                              className="h-2.5 flex-1 rounded-[3px] border border-black/10 dark:border-white/15"
                              style={{ backgroundColor: `rgb(${keySwatch})` }}
                            />
                            <span
                              className="h-2.5 w-3 rounded-[3px] border border-black/10 dark:border-white/15"
                              style={{ backgroundColor: `rgb(${modSwatch})` }}
                            />
                            <span
                              className="h-2.5 w-2.5 rounded-[3px]"
                              style={{ backgroundColor: preset.accentHex }}
                            />
                          </div>
                          <span className="truncate w-full">{preset.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className={`pt-2 border-t ${divider} space-y-2.5`}>
                <MiniSectionHeader index="03" title="Wave & Aura" isDark={isDark} />
                <SliderRow
                  label="AI keycap aura glow"
                  valueDisplay={`${settings.keycapAuraIntensity ?? 68}%`}
                  min={0}
                  max={100}
                  step={2}
                  value={settings.keycapAuraIntensity ?? 68}
                  onChange={(v) => onUpdateSettings({ keycapAuraIntensity: v })}
                  isDark={isDark}
                />
                <SliderRow
                  label="Wave blur intensity"
                  valueDisplay={`${settings.waveBlurIntensity}px`}
                  min={0}
                  max={32}
                  step={1}
                  value={settings.waveBlurIntensity}
                  onChange={(v) => onUpdateSettings({ waveBlurIntensity: v })}
                  isDark={isDark}
                />
                <SliderRow
                  label="Wave speed"
                  valueDisplay={`${(settings.waveSpeedMs / 1000).toFixed(2)}s`}
                  min={600}
                  max={2200}
                  step={50}
                  value={settings.waveSpeedMs}
                  onChange={(v) => onUpdateSettings({ waveSpeedMs: v })}
                  isDark={isDark}
                />
                <div>
                  <div className={`text-[11px] font-medium mb-1.5 ${textMuted}`}>
                    Aura color &amp; gradient ({WAVE_AURA_PRESETS.length})
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {WAVE_AURA_PRESETS.map((aura) => (
                      <button
                        key={aura.id}
                        type="button"
                        onClick={() => onUpdateSettings({ waveAuraColor: aura.id })}
                        className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-[10.5px] font-medium border transition-all duration-150 active:scale-95 ${
                          settings.waveAuraColor === aura.id
                            ? 'border-blue-500 bg-blue-600/20 text-blue-600 dark:text-blue-300'
                            : isDark
                            ? 'border-white/10 text-slate-200 hover:bg-white/10'
                            : 'border-black/10 text-slate-800 hover:bg-black/5'
                        }`}
                      >
                        <span
                          className="w-3 h-3 rounded-full shrink-0 border border-black/10"
                          style={{
                            background: `linear-gradient(135deg, rgb(${aura.rgbPrimary}) 0%, rgb(${aura.rgbSecondary}) 52%, rgb(${aura.rgbTertiary}) 100%)`,
                          }}
                        />
                        <span className="truncate">{aura.name.split(' ')[0]}</span>
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <div className={`text-[11px] font-medium mb-1.5 ${textMuted}`}>
                    Animation curve
                  </div>
                  <div className="grid grid-cols-4 gap-1">
                    {WAVE_CURVE_PRESETS.map((curve) => (
                      <button
                        key={curve.id}
                        type="button"
                        onClick={() => onUpdateSettings({ waveCurve: curve.id })}
                        className={`py-1 rounded-lg text-[10px] font-medium border transition-all duration-150 active:scale-95 ${
                          settings.waveCurve === curve.id
                            ? 'border-blue-500 bg-blue-600 text-white'
                            : isDark
                            ? 'border-white/10 text-slate-200 hover:bg-white/10'
                            : 'border-black/10 text-slate-800 hover:bg-black/5'
                        }`}
                      >
                        {curve.name}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className={`pt-2 border-t ${divider} space-y-2`}>
                <MiniSectionHeader index="04" title="Wallpapers" isDark={isDark} />
                <div className="grid grid-cols-2 gap-1.5">
                  {WALLPAPER_PRESETS.map((wp) => (
                    <button
                      key={wp.id}
                      type="button"
                      onClick={() => onUpdateSettings({ wallpaperId: wp.id })}
                      className={`px-2 py-1.5 rounded-lg text-[11px] font-medium border text-left truncate transition-all duration-150 active:scale-95 ${
                        settings.wallpaperId === wp.id
                          ? 'border-blue-500 bg-blue-600/20 text-blue-600 dark:text-blue-300'
                          : isDark
                          ? 'border-white/10 text-slate-200 hover:bg-white/10'
                          : 'border-black/10 text-slate-800 hover:bg-black/5'
                      }`}
                    >
                      {wp.name}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {section === 'keycaps' && (
            <>
              <div className="space-y-2">
                <MiniSectionHeader index="01" title="Aura Theme Presets" isDark={isDark} />
                <div className="grid grid-cols-2 gap-1.5">
                  {AURA_THEME_PRESETS.map((preset) => {
                    const active = settings.activeAuraThemeId === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() =>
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
                          })
                        }
                        className={`flex flex-col gap-1 px-2 py-1.5 rounded-lg border text-left transition-all duration-150 active:scale-95 ${
                          active
                            ? 'border-purple-500 bg-purple-600/20 text-purple-200'
                            : isDark
                            ? 'border-white/10 text-slate-200 hover:bg-white/10'
                            : 'border-black/10 text-slate-800 hover:bg-black/5'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1 w-full">
                          <span className="text-[10.5px] font-semibold truncate">{preset.name}</span>
                          <span className="flex items-center gap-0.5 shrink-0">
                            {preset.paletteSwatches.slice(0, 3).map((hex, i) => (
                              <span
                                key={i}
                                className="w-2 h-2 rounded-full border border-black/15"
                                style={{ backgroundColor: hex }}
                              />
                            ))}
                          </span>
                        </div>
                        <span className="text-[9.5px] opacity-75 capitalize truncate">
                          {preset.keycapShape} · {preset.keyStyleMode}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className={`pt-2 border-t ${divider} space-y-2`}>
                <MiniSectionHeader index="02" title="Shape, Borders &amp; Blur" isDark={isDark} />
                <div className="grid grid-cols-5 gap-1">
                  {(
                    [
                      { id: 'rounded', label: 'Round' },
                      { id: 'squircle', label: 'Squircle' },
                      { id: 'pill', label: 'Pill' },
                      { id: 'chamfer', label: 'Chamfer' },
                      { id: 'flat', label: 'Flat' },
                    ] as { id: KeycapShape; label: string }[]
                  ).map((shape) => (
                    <button
                      key={shape.id}
                      type="button"
                      onClick={() =>
                        onUpdateSettings({ keycapShape: shape.id, activeAuraThemeId: undefined })
                      }
                      className={`py-1 rounded text-[10px] font-medium border transition-all duration-150 active:scale-95 ${
                        (settings.keycapShape ?? 'rounded') === shape.id
                          ? 'border-blue-500 bg-blue-600 text-white'
                          : isDark
                          ? 'border-white/10 text-slate-200'
                          : 'border-black/10 text-slate-700'
                      }`}
                    >
                      {shape.label}
                    </button>
                  ))}
                </div>

                <SliderRow
                  label="3D skirt depth"
                  valueDisplay={`${settings.keycapDepthPx ?? 2}px`}
                  min={0}
                  max={8}
                  step={1}
                  value={settings.keycapDepthPx ?? 2}
                  onChange={(v) => onUpdateSettings({ keycapDepthPx: v, activeAuraThemeId: undefined })}
                  isDark={isDark}
                />
                <SliderRow
                  label="Keycap scale"
                  valueDisplay={`${Math.round((settings.keycapScale ?? 1) * 100)}%`}
                  min={78}
                  max={112}
                  step={1}
                  value={Math.round((settings.keycapScale ?? 1) * 100)}
                  onChange={(v) =>
                    onUpdateSettings({ keycapScale: v / 100, activeAuraThemeId: undefined })
                  }
                  isDark={isDark}
                />
                <SliderRow
                  label="Per-keycap blur"
                  valueDisplay={`${settings.keycapBlurPx ?? 8}px`}
                  min={0}
                  max={28}
                  step={1}
                  value={settings.keycapBlurPx ?? 8}
                  disabled={!settings.blurEnabled}
                  onChange={(v) => onUpdateSettings({ keycapBlurPx: v, activeAuraThemeId: undefined })}
                  isDark={isDark}
                />
                <SliderRow
                  label="Border thickness"
                  valueDisplay={`${(settings.keyBorderWidthPx ?? 1).toFixed(1)}px`}
                  min={0.5}
                  max={3.5}
                  step={0.5}
                  value={settings.keyBorderWidthPx ?? 1}
                  disabled={settings.keyStyleMode === 'none'}
                  onChange={(v) =>
                    onUpdateSettings({ keyBorderWidthPx: v, activeAuraThemeId: undefined })
                  }
                  isDark={isDark}
                />
                <SliderRow
                  label="Aura gradient angle"
                  valueDisplay={`${settings.keycapGradientAngle ?? 135}°`}
                  min={0}
                  max={360}
                  step={5}
                  value={settings.keycapGradientAngle ?? 135}
                  onChange={(v) =>
                    onUpdateSettings({ keycapGradientAngle: v, activeAuraThemeId: undefined })
                  }
                  isDark={isDark}
                />
              </div>
            </>
          )}

          {section === 'prefs' && (
            <>
              <div className="space-y-2.5">
                <MiniSectionHeader index="01" title="Layout" isDark={isDark} />
                <ToggleRow
                  label="Number row"
                  checked={settings.showNumberRow}
                  onChange={(v) => onUpdateSettings({ showNumberRow: v })}
                  isDark={isDark}
                />
                <div>
                  <div className={`text-[11px] font-medium mb-1 ${textMuted}`}>Height preset</div>
                  <div className="grid grid-cols-5 gap-1">
                    {(
                      [
                        { id: 'short', alphaH: 37, bottomH: 38 },
                        { id: 'mid-short', alphaH: 41, bottomH: 42 },
                        { id: 'normal', alphaH: 45, bottomH: 46 },
                        { id: 'mid-tall', alphaH: 49, bottomH: 50 },
                        { id: 'tall', alphaH: 53, bottomH: 54 },
                      ] as { id: KeyboardHeightOption; alphaH: number; bottomH: number }[]
                    ).map((h) => (
                      <button
                        key={h.id}
                        type="button"
                        onClick={() =>
                          onUpdateSettings({
                            keyboardHeight: h.id,
                            alphaKeyHeightPx: h.alphaH,
                            bottomRowHeightPx: h.bottomH,
                          })
                        }
                        className={`py-1 rounded text-[10px] font-medium capitalize border transition-all duration-150 active:scale-95 ${
                          settings.keyboardHeight === h.id
                            ? 'border-blue-500 bg-blue-600 text-white'
                            : isDark
                            ? 'border-white/10 text-slate-200'
                            : 'border-black/10 text-slate-700'
                        }`}
                      >
                        {h.id.replace('mid-', 'm-')}
                      </button>
                    ))}
                  </div>
                </div>

                <div className={`pt-1 border-t ${divider} space-y-2`}>
                  <div className={`text-[10.5px] font-semibold ${textMain}`}>
                    Other keys (Letters &amp; Numbers)
                  </div>
                  <SliderRow
                    label="Other key height"
                    valueDisplay={`${settings.alphaKeyHeightPx ?? 45}px`}
                    min={34}
                    max={58}
                    step={1}
                    value={settings.alphaKeyHeightPx ?? 45}
                    onChange={(v) => onUpdateSettings({ alphaKeyHeightPx: v })}
                    isDark={isDark}
                  />
                  <SliderRow
                    label="Other key spacing"
                    valueDisplay={`${settings.alphaKeyGapPx ?? 4}px`}
                    min={1}
                    max={10}
                    step={1}
                    value={settings.alphaKeyGapPx ?? 4}
                    onChange={(v) => onUpdateSettings({ alphaKeyGapPx: v })}
                    isDark={isDark}
                  />
                  <SliderRow
                    label="Corner radius"
                    valueDisplay={`${settings.keyCornerRadiusPx ?? 8}px`}
                    min={3}
                    max={16}
                    step={1}
                    value={settings.keyCornerRadiusPx ?? 8}
                    onChange={(v) => onUpdateSettings({ keyCornerRadiusPx: v })}
                    isDark={isDark}
                  />
                </div>

                <div className={`pt-1 border-t ${divider} space-y-2`}>
                  <div className={`text-[10.5px] font-semibold ${textMain}`}>
                    Bottom row (Space, Emoji &amp; Utility)
                  </div>
                  <SliderRow
                    label="Bottom row height"
                    valueDisplay={`${settings.bottomRowHeightPx ?? 46}px`}
                    min={34}
                    max={62}
                    step={1}
                    value={settings.bottomRowHeightPx ?? 46}
                    onChange={(v) => onUpdateSettings({ bottomRowHeightPx: v })}
                    isDark={isDark}
                  />
                  <SliderRow
                    label="Bottom row spacing"
                    valueDisplay={`${settings.bottomRowGapPx ?? 5}px`}
                    min={1}
                    max={12}
                    step={1}
                    value={settings.bottomRowGapPx ?? 5}
                    onChange={(v) => onUpdateSettings({ bottomRowGapPx: v })}
                    isDark={isDark}
                  />
                  <SliderRow
                    label="Spacebar width"
                    valueDisplay={`${(settings.spacebarWidthWeight ?? 4.1).toFixed(1)}×`}
                    min={2.6}
                    max={6.2}
                    step={0.1}
                    value={settings.spacebarWidthWeight ?? 4.1}
                    onChange={(v) => onUpdateSettings({ spacebarWidthWeight: v })}
                    isDark={isDark}
                  />
                  <SliderRow
                    label="Emoji key width"
                    valueDisplay={`${(settings.emojiKeyWidthWeight ?? 1.0).toFixed(2)}×`}
                    min={0.7}
                    max={1.8}
                    step={0.05}
                    value={settings.emojiKeyWidthWeight ?? 1.0}
                    onChange={(v) => onUpdateSettings({ emojiKeyWidthWeight: v })}
                    isDark={isDark}
                  />
                  <SliderRow
                    label="Edge keys width"
                    valueDisplay={`${(settings.bottomUtilityWidthWeight ?? 1.15).toFixed(2)}×`}
                    min={0.7}
                    max={1.9}
                    step={0.05}
                    value={settings.bottomUtilityWidthWeight ?? 1.15}
                    onChange={(v) => onUpdateSettings({ bottomUtilityWidthWeight: v })}
                    isDark={isDark}
                  />
                </div>

                <div>
                  <div className={`text-[11px] font-medium mb-1 ${textMuted}`}>One-handed mode</div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['off', 'left', 'right'] as OneHandedMode[]).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => onUpdateSettings({ oneHandedMode: mode })}
                        className={`py-1 rounded-lg text-[11px] font-medium capitalize border transition-all duration-150 active:scale-95 ${
                          settings.oneHandedMode === mode
                            ? 'border-blue-500 bg-blue-600 text-white'
                            : isDark
                            ? 'border-white/10 text-slate-200'
                            : 'border-black/10 text-slate-700'
                        }`}
                      >
                        {mode}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className={`pt-2 border-t ${divider} space-y-2.5`}>
                <MiniSectionHeader index="02" title="Touch & Sound (A–Z)" isDark={isDark} />
                <ToggleRow
                  label="Haptic vibration"
                  checked={settings.hapticFeedback}
                  onChange={(v) => onUpdateSettings({ hapticFeedback: v })}
                  isDark={isDark}
                />
                <ToggleRow
                  label="Popup on keypress"
                  checked={settings.popupOnKeypress}
                  onChange={(v) => onUpdateSettings({ popupOnKeypress: v })}
                  isDark={isDark}
                />
                <ToggleRow
                  label="Sound on keypress"
                  checked={settings.soundOnKeypress}
                  onChange={(v) => onUpdateSettings({ soundOnKeypress: v })}
                  isDark={isDark}
                />
              </div>
            </>
          )}

          {section === 'correction' && (
            <>
              <div className="space-y-2.5">
                <MiniSectionHeader index="01" title="Typing Rules (A–Z)" isDark={isDark} />
                <ToggleRow
                  label="Auto-capitalization"
                  checked={settings.autoCapitalize}
                  onChange={(v) => onUpdateSettings({ autoCapitalize: v })}
                  isDark={isDark}
                />
                <ToggleRow
                  label="Auto-correction"
                  checked={settings.autoCorrect}
                  onChange={(v) => onUpdateSettings({ autoCorrect: v })}
                  isDark={isDark}
                />
                <ToggleRow
                  label="Block offensive words"
                  checked={settings.blockOffensiveWords}
                  onChange={(v) => onUpdateSettings({ blockOffensiveWords: v })}
                  isDark={isDark}
                />
                <ToggleRow
                  label="Double-space period"
                  checked={settings.doubleSpacePeriod}
                  onChange={(v) => onUpdateSettings({ doubleSpacePeriod: v })}
                  isDark={isDark}
                />
                <ToggleRow
                  label="Show suggestion strip"
                  checked={settings.showSuggestions}
                  onChange={(v) => onUpdateSettings({ showSuggestions: v })}
                  isDark={isDark}
                />
              </div>

              <div className={`pt-2 border-t ${divider} space-y-2`}>
                <MiniSectionHeader index="02" title="Personal Dictionary (A–Z)" isDark={isDark} />
                <form onSubmit={handleAddWord} className="flex gap-1.5">
                  <input
                    type="text"
                    value={newWord}
                    onChange={(e) => setNewWord(e.target.value)}
                    placeholder="Add custom word..."
                    className={`flex-1 px-2.5 py-1 rounded-lg border text-xs outline-none ${
                      isDark
                        ? 'bg-white/10 border-white/15 text-white placeholder:text-slate-400'
                        : 'bg-white/75 border-black/10 text-slate-900 placeholder:text-slate-500'
                    }`}
                  />
                  <button
                    type="submit"
                    className="px-2.5 py-1 rounded-lg bg-blue-600 text-white text-xs font-medium flex items-center gap-1 transition-all duration-150 active:scale-95"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add
                  </button>
                </form>
                <div className="flex flex-wrap gap-1.5">
                  {sortedDictionary.map((word) => (
                    <span
                      key={word}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] ${
                        isDark ? 'bg-white/12 text-slate-100' : 'bg-black/8 text-slate-800'
                      }`}
                    >
                      {word}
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
                        className="opacity-70 hover:opacity-100"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
              <div className={`pt-2 border-t ${divider} space-y-2`}>
                <MiniSectionHeader index="03" title="Nād (नाद) AI Mode" isDark={isDark} />
                <div className="grid grid-cols-3 gap-1.5">
                  {(['clean', 'concise', 'verbatim'] as WhisperFlowMode[]).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => onUpdateSettings({ whisperflowMode: m })}
                      className={`py-1 rounded-lg text-[11px] font-medium capitalize border transition-all duration-150 active:scale-95 ${
                        (settings.whisperflowMode ?? 'clean') === m
                          ? 'border-purple-500 bg-purple-600 text-white'
                          : isDark
                          ? 'border-white/10 text-slate-200'
                          : 'border-black/10 text-slate-700'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

interface MiniSectionHeaderProps {
  index: string;
  title: string;
  isDark: boolean;
}

const MiniSectionHeader: React.FC<MiniSectionHeaderProps> = ({ index, title, isDark }) => (
  <div className="flex items-center gap-1.5">
    <span className="font-mono text-[10px] font-semibold text-blue-500 tabular-nums">{index}</span>
    <span
      className={`text-[11px] font-semibold uppercase tracking-wide ${
        isDark ? 'text-slate-200' : 'text-slate-700'
      }`}
    >
      {title}
    </span>
  </div>
);

interface ToggleRowProps {
  label: string;
  sublabel?: string;
  checked: boolean;
  onChange: (value: boolean) => void;
  isDark: boolean;
}

const ToggleRow: React.FC<ToggleRowProps> = ({ label, sublabel, checked, onChange, isDark }) => (
  <div className="flex items-center justify-between gap-2">
    <div>
      <div className={`text-xs font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>
        {label}
      </div>
      {sublabel && (
        <div className={`text-[10px] ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
          {sublabel}
        </div>
      )}
    </div>
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative w-9 h-5 rounded-full transition-colors duration-200 shrink-0 ${
        checked ? 'bg-blue-600' : isDark ? 'bg-white/20' : 'bg-black/20'
      }`}
    >
      <span
        className={`block w-3.5 h-3.5 rounded-full bg-white shadow-sm transition-transform duration-200 ease-[cubic-bezier(0.34,1.45,0.64,1)] ${
          checked ? 'translate-x-4.5' : 'translate-x-1'
        }`}
      />
    </button>
  </div>
);

interface SliderRowProps {
  label: string;
  valueDisplay: string;
  min: number;
  max: number;
  step: number;
  value: number;
  disabled?: boolean;
  onChange: (value: number) => void;
  isDark: boolean;
}

const SliderRow: React.FC<SliderRowProps> = ({
  label,
  valueDisplay,
  min,
  max,
  step,
  value,
  disabled,
  onChange,
  isDark,
}) => (
  <div className={disabled ? 'opacity-45 pointer-events-none transition-opacity' : 'transition-opacity'}>
    <div className="flex items-center justify-between text-[11px] mb-1">
      <span className={isDark ? 'text-slate-200' : 'text-slate-700'}>{label}</span>
      <span className={`font-mono tabular-nums ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
        {valueDisplay}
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
