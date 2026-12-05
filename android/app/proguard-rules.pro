# BlurBoard Keyboard ProGuard rules
-keepattributes JavascriptInterface
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}
-keep class com.blurboard.keyboard.KeyboardBridge { *; }
