package com.blurboard.keyboard

import android.content.Context
import android.os.Build
import android.os.CombinedVibration
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.view.KeyEvent
import android.view.inputmethod.EditorInfo
import android.view.inputmethod.InputConnection
import android.webkit.JavascriptInterface

class KeyboardBridge(
    private val context: Context,
    private val inputConnectionProvider: () -> InputConnection?,
    private val editorInfoProvider: () -> EditorInfo?,
    private val nadEngine: NadSpeechEngine
) {

    private val vibrator: Vibrator? by lazy {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            val vm = context.getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as? VibratorManager
            vm?.defaultVibrator
        } else {
            @Suppress("DEPRECATION")
            context.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
        }
    }

    @JavascriptInterface
    fun commitText(text: String) {
        val ic = inputConnectionProvider() ?: return
        ic.commitText(text, 1)
    }

    @JavascriptInterface
    fun deleteBack() {
        val ic = inputConnectionProvider() ?: return
        val selectedText = ic.getSelectedText(0)
        if (selectedText.isNullOrEmpty()) {
            ic.deleteSurroundingText(1, 0)
        } else {
            ic.commitText("", 1)
        }
    }

    @JavascriptInterface
    fun deleteWord() {
        val ic = inputConnectionProvider() ?: return
        val textBefore = ic.getTextBeforeCursor(60, 0)?.toString() ?: ""
        if (textBefore.isEmpty()) return

        // Delete trailing whitespace and then word characters
        val trimmed = textBefore.trimEnd()
        val trailingSpaces = textBefore.length - trimmed.length
        val wordLen = trimmed.takeLastWhile { !it.isWhitespace() }.length
        val totalToDelete = trailingSpaces + wordLen

        if (totalToDelete > 0) {
            ic.deleteSurroundingText(totalToDelete, 0)
        } else {
            ic.deleteSurroundingText(1, 0)
        }
    }

    @JavascriptInterface
    fun moveCursor(delta: Int) {
        val ic = inputConnectionProvider() ?: return
        val before = ic.getTextBeforeCursor(200, 0)?.length ?: 0
        val after = ic.getTextAfterCursor(200, 0)?.length ?: 0
        val newPos = (before + delta).coerceIn(0, before + after)
        ic.setSelection(newPos, newPos)
    }

    @JavascriptInterface
    fun sendEnter() {
        val ic = inputConnectionProvider() ?: return
        val info = editorInfoProvider()

        val action = info?.imeOptions?.and(EditorInfo.IME_MASK_ACTION) ?: EditorInfo.IME_ACTION_NONE
        if (action != EditorInfo.IME_ACTION_NONE && action != EditorInfo.IME_ACTION_UNSPECIFIED) {
            ic.performEditorAction(action)
        } else {
            // Default to Enter key event
            ic.sendKeyEvent(KeyEvent(KeyEvent.ACTION_DOWN, KeyEvent.KEYCODE_ENTER))
            ic.sendKeyEvent(KeyEvent(KeyEvent.ACTION_UP, KeyEvent.KEYCODE_ENTER))
        }
    }

    @JavascriptInterface
    fun triggerHaptic(intensityMs: Int) {
        val v = vibrator ?: return
        val duration = intensityMs.coerceIn(5, 50).toLong()

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val effect = VibrationEffect.createOneShot(duration, VibrationEffect.DEFAULT_AMPLITUDE)
            v.vibrate(effect)
        } else {
            @Suppress("DEPRECATION")
            v.vibrate(duration)
        }
    }

    @JavascriptInterface
    fun startNadListening() {
        nadEngine.startListening()
    }

    @JavascriptInterface
    fun stopNadListening() {
        nadEngine.stopListening()
    }

    @JavascriptInterface
    fun isImeMode(): Boolean = true
}
