export type TintPresetId =
  | 'auto'
  | 'frost'
  | 'obsidian'
  | 'cobalt'
  | 'iris'
  | 'sage'
  | 'rose'
  | 'sand';

export type KeyStyleMode = 'faded' | 'solid' | 'neon' | 'double' | 'none';

export type KeycapShape = 'rounded' | 'squircle' | 'pill' | 'chamfer' | 'flat';

export type KeyFontWeight = 'light' | 'medium' | 'bold';

export type WhisperFlowMode = 'clean' | 'concise' | 'verbatim';

export type WaveAuraId =
  | 'violet'
  | 'plasma'
  | 'neural'
  | 'ocean'
  | 'emerald'
  | 'amber'
  | 'crimson'
  | 'frost';

export type WaveCurveId = 'fluid' | 'silk' | 'spring' | 'gentle';

export type KeyboardHeightOption = 'short' | 'mid-short' | 'normal' | 'mid-tall' | 'tall';

export type OneHandedMode = 'off' | 'left' | 'right';

export type ThemeMode = 'light' | 'dark' | 'auto';

export type ActiveKeyboardPanel = 'keyboard' | 'emoji' | 'clipboard' | 'settings';

export type KeyboardLayer = 'alpha' | 'symbols1' | 'symbols2';

export type ShiftState = 'off' | 'shifted' | 'caps';

export type SettingsTab = 'blur' | 'keycaps' | 'preferences' | 'correction' | 'clipboard';

export interface KeyboardSettings {
  // BlurKeyboardSample Appearance & Blur Controls
  blurEnabled: boolean;
  blurRadius: number;
  blurSaturation: number;
  tintPreset: TintPresetId;
  tintOpacity: number;
  keycapOpacity: number;
  keycapAuraIntensity: number;
  showKeyBorders: boolean;
  keyStyleMode: KeyStyleMode;
  themeMode: ThemeMode;
  wallpaperId: string;

  // Extreme Keycap Studio Controls
  keycapShape: KeycapShape;
  keycapDepthPx: number;
  keycapScale: number;
  keycapBlurPx: number;
  keycapSaturation: number;
  keycapGradientAngle: number;
  keyBorderWidthPx: number;
  keyBorderOpacity: number;
  keyFontWeight: KeyFontWeight;
  keyFontScale: number;
  useCustomKeyColors: boolean;
  customKeyHex: string;
  customModifierHex: string;
  customAccentHex: string;
  activeAuraThemeId?: string;

  // Wave, Aura & Motion Controls
  waveBlurIntensity: number;
  waveAuraColor: WaveAuraId;
  waveSpeedMs: number;
  waveCurve: WaveCurveId;

  // WhisperFlow Speech AI
  whisperflowMode: WhisperFlowMode;

  // Gboard Preferences & Separate Key Sizing / Spacing
  showNumberRow: boolean;
  keyboardHeight: KeyboardHeightOption;
  alphaKeyHeightPx: number;
  alphaKeyGapPx: number;
  bottomRowHeightPx: number;
  bottomRowGapPx: number;
  spacebarWidthWeight: number;
  emojiKeyWidthWeight: number;
  bottomUtilityWidthWeight: number;
  keyCornerRadiusPx: number;
  oneHandedMode: OneHandedMode;
  popupOnKeypress: boolean;
  longPressDelayMs: number;
  soundOnKeypress: boolean;
  soundVolume: number;
  hapticFeedback: boolean;

  // Gboard Text Correction & Dictionary
  showSuggestions: boolean;
  autoCorrect: boolean;
  autoCapitalize: boolean;
  doubleSpacePeriod: boolean;
  blockOffensiveWords: boolean;
  personalDictionary: string[];

  // Clipboard
  clipboardEnabled: boolean;
}

export interface WallpaperPreset {
  id: string;
  name: string;
  subtitle: string;
  imageUrl?: string;
  cssGradient: string;
  accentHex: string;
  recommendedDark: boolean;
}

export interface TintPreset {
  id: TintPresetId;
  name: string;
  subtitle: string;
  lightSurfaceRgb: string;
  darkSurfaceRgb: string;
  lightKeyRgb: string;
  darkKeyRgb: string;
  lightModifierRgb: string;
  darkModifierRgb: string;
  accentHex: string;
}

export interface WaveAuraPreset {
  id: WaveAuraId;
  name: string;
  swatchHex: string;
  rgbPrimary: string;
  rgbSecondary: string;
  rgbTertiary: string;
  rgbHighlight: string;
}

export interface WaveCurvePreset {
  id: WaveCurveId;
  name: string;
  cubicBezier: string;
}

export interface AuraThemePreset {
  id: string;
  name: string;
  subtitle: string;
  tintPreset: TintPresetId;
  waveAuraColor: WaveAuraId;
  themeMode: ThemeMode;
  wallpaperId: string;
  keycapShape: KeycapShape;
  keyStyleMode: KeyStyleMode;
  keyCornerRadiusPx: number;
  keycapDepthPx: number;
  keycapBlurPx: number;
  keycapSaturation: number;
  keycapAuraIntensity: number;
  keycapGradientAngle: number;
  keyBorderWidthPx: number;
  keyBorderOpacity: number;
  tintOpacity: number;
  keycapOpacity: number;
  paletteSwatches: [string, string, string, string];
}

export interface ClipboardItem {
  id: string;
  text: string;
  pinned: boolean;
  createdAt: number;
}

export interface ChatMessage {
  id: string;
  sender: 'me' | 'alex';
  text: string;
  timestamp: string;
  imageUrl?: string;
  imageCaption?: string;
  linkCard?: {
    domain: string;
    title: string;
    description: string;
  };
}

export interface AutoCorrectSnapshot {
  original: string;
  corrected: string;
  startIndex: number;
  endIndex: number;
}
