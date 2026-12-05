package com.blurboard.keyboard

import android.annotation.SuppressLint
import android.graphics.Color
import android.inputmethodservice.InputMethodService
import android.view.View
import android.view.inputmethod.EditorInfo
import android.webkit.WebChromeClient
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient

class BlurBoardIME : InputMethodService() {

    private var keyboardWebView: WebView? = null
    private var nadSpeechEngine: NadSpeechEngine? = null
    private var keyboardBridge: KeyboardBridge? = null

    override fun onCreate() {
        super.onCreate()
        nadSpeechEngine = NadSpeechEngine(
            context = this,
            webViewProvider = { keyboardWebView },
            onTranscriptFinal = { transcript ->
                currentInputConnection?.commitText("$transcript ", 1)
            }
        )
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreateInputView(): View {
        val view = layoutInflater.inflate(R.layout.keyboard_view, null)
        val webView = view.findViewById<WebView>(R.id.keyboardWebView)
        keyboardWebView = webView

        val bridge = KeyboardBridge(
            context = this,
            inputConnectionProvider = { currentInputConnection },
            editorInfoProvider = { currentInputEditorInfo },
            nadEngine = nadSpeechEngine ?: NadSpeechEngine(this, { webView }) { t ->
                currentInputConnection?.commitText("$t ", 1)
            }
        )
        keyboardBridge = bridge

        // Configure hardware acceleration and transparent background for live glass refraction
        webView.setBackgroundColor(Color.TRANSPARENT)
        webView.setLayerType(View.LAYER_TYPE_HARDWARE, null)

        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            allowFileAccess = true
            databaseEnabled = true
            cacheMode = WebSettings.LOAD_DEFAULT
            useWideViewPort = true
            loadWithOverviewMode = true
            displayZoomControls = false
            setSupportZoom(false)
        }

        webView.webViewClient = object : WebViewClient() {
            override fun onPageFinished(view: WebView?, url: String?) {
                super.onPageFinished(view, url)
                // Ensure page body stays transparent inside the Android window
                view?.evaluateJavascript(
                    "document.documentElement.style.background = 'transparent'; document.body.style.background = 'transparent';",
                    null
                )
            }
        }

        webView.webChromeClient = WebChromeClient()

        // Expose native bridge to window.AndroidKeyboard
        webView.addJavascriptInterface(bridge, "AndroidKeyboard")

        // Load built BlurBoard web application in IME mode
        webView.loadUrl("file:///android_asset/web/index.html?mode=ime")

        return view
    }

    override fun onStartInputView(info: EditorInfo?, restarting: Boolean) {
        super.onStartInputView(info, restarting)
        keyboardWebView?.evaluateJavascript(
            "window.dispatchEvent(new CustomEvent('androidInputStarted'));",
            null
        )
    }

    override fun onFinishInputView(finishingInput: Boolean) {
        super.onFinishInputView(finishingInput)
        nadSpeechEngine?.stopListening()
    }

    override fun onDestroy() {
        nadSpeechEngine?.stopListening()
        keyboardWebView?.apply {
            removeJavascriptInterface("AndroidKeyboard")
            clearHistory()
            clearCache(true)
            loadUrl("about:blank")
            destroy()
        }
        keyboardWebView = null
        super.onDestroy()
    }
}
