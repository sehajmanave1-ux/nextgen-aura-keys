export interface AndroidKeyboardInterface {
  commitText?: (text: string) => void;
  deleteBack?: () => void;
  deleteWord?: () => void;
  moveCursor?: (delta: number) => void;
  sendEnter?: () => void;
  triggerHaptic?: (intensity: number) => void;
  startNadListening?: () => void;
  stopNadListening?: () => void;
  isImeMode?: () => boolean;
}

declare global {
  interface Window {
    AndroidKeyboard?: AndroidKeyboardInterface;
    onNadSpeechResult?: (text: string, isFinal: boolean) => void;
    onNadSpeechLevel?: (level: number) => void;
    onNadSpeechError?: (error: string) => void;
  }
}

export function isNativeAndroidIme(): boolean {
  if (typeof window === 'undefined') return false;
  const urlParams = new URLSearchParams(window.location.search);
  if (urlParams.get('mode') === 'ime') return true;
  if (Boolean(window.AndroidKeyboard)) return true;
  return false;
}

export function commitToAndroid(text: string): boolean {
  if (typeof window !== 'undefined' && window.AndroidKeyboard?.commitText) {
    window.AndroidKeyboard.commitText(text);
    return true;
  }
  return false;
}

export function backspaceAndroid(): boolean {
  if (typeof window !== 'undefined' && window.AndroidKeyboard?.deleteBack) {
    window.AndroidKeyboard.deleteBack();
    return true;
  }
  return false;
}

export function deleteWordAndroid(): boolean {
  if (typeof window !== 'undefined' && window.AndroidKeyboard?.deleteWord) {
    window.AndroidKeyboard.deleteWord();
    return true;
  }
  return false;
}

export function moveCursorAndroid(delta: number): boolean {
  if (typeof window !== 'undefined' && window.AndroidKeyboard?.moveCursor) {
    window.AndroidKeyboard.moveCursor(delta);
    return true;
  }
  return false;
}

export function sendEnterAndroid(): boolean {
  if (typeof window !== 'undefined' && window.AndroidKeyboard?.sendEnter) {
    window.AndroidKeyboard.sendEnter();
    return true;
  }
  return false;
}

export function triggerAndroidHaptic(intensity: number): boolean {
  if (typeof window !== 'undefined' && window.AndroidKeyboard?.triggerHaptic) {
    window.AndroidKeyboard.triggerHaptic(intensity);
    return true;
  }
  return false;
}
