package com.pedro.elgta7;

import android.app.Activity;
import android.content.Context;
import android.hardware.input.InputManager;
import android.os.Bundle;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.view.InputDevice;
import android.view.KeyEvent;
import android.view.MotionEvent;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import android.webkit.WebViewClient;

/** Casca do jogo: WebView em tela cheia + controle, mouse e vibração nativos. */
public class MainActivity extends Activity implements InputManager.InputDeviceListener {
    private WebView web;
    private final float[] axes = new float[4];
    private int keys = 0, hat = 0, triggers = 0;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        web = new WebView(this);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        web.getSettings().setAllowFileAccess(true);
        web.getSettings().setMediaPlaybackRequiresUserGesture(false);
        web.getSettings().setTextZoom(100);
        web.setBackgroundColor(0xFF0B1030);
        web.addJavascriptInterface(new Bridge(), "Android");
        web.setWebViewClient(new WebViewClient() {
            @Override public void onPageFinished(WebView v, String url) { countPads(); }
        });
        web.setOnCapturedPointerListener((v, e) -> {
            if (e.getActionMasked() == MotionEvent.ACTION_MOVE) js("nativeMouse(" + e.getX() + "," + e.getY() + ")");
            return true;
        });
        setContentView(web);
        web.requestFocus();
        ((InputManager) getSystemService(Context.INPUT_SERVICE)).registerInputDeviceListener(this, null);
        web.loadUrl("file:///android_asset/index.html");
    }

    private class Bridge {
        @JavascriptInterface public void vibrate(int ms) {
            Vibrator v = (Vibrator) getSystemService(Context.VIBRATOR_SERVICE);
            if (v != null) v.vibrate(VibrationEffect.createOneShot(ms, VibrationEffect.DEFAULT_AMPLITUDE));
        }
        @JavascriptInterface public void capture(boolean on) {
            runOnUiThread(() -> { if (on) web.requestPointerCapture(); else web.releasePointerCapture(); });
        }
        @JavascriptInterface public void exit() { runOnUiThread(MainActivity.this::finish); }
    }

    private void js(String call) { web.evaluateJavascript("window." + call, null); }

    private static boolean isPad(InputDevice d) {
        if (d == null || d.isVirtual()) return false;
        int s = d.getSources();
        return (s & InputDevice.SOURCE_GAMEPAD) == InputDevice.SOURCE_GAMEPAD
                || (s & InputDevice.SOURCE_JOYSTICK) == InputDevice.SOURCE_JOYSTICK;
    }

    private void countPads() {
        int n = 0;
        for (int id : InputDevice.getDeviceIds()) if (isPad(InputDevice.getDevice(id))) n++;
        js("nativePadCount && window.nativePadCount(" + n + ")");
    }

    @Override public void onInputDeviceAdded(int id) { countPads(); }
    @Override public void onInputDeviceChanged(int id) { }
    @Override public void onInputDeviceRemoved(int id) { keys = 0; hat = 0; triggers = 0; countPads(); }

    private void sendPad() {
        js("nativePad && window.nativePad([" + axes[0] + "," + axes[1] + "," + axes[2] + "," + axes[3] + "]," + (keys | hat | triggers) + ")");
    }

    // índices do mapeamento padrão de controle (o mesmo do Xbox)
    private static int button(int code) {
        switch (code) {
            case KeyEvent.KEYCODE_BUTTON_A: return 0;
            case KeyEvent.KEYCODE_BUTTON_B: return 1;
            case KeyEvent.KEYCODE_BUTTON_X: return 2;
            case KeyEvent.KEYCODE_BUTTON_Y: return 3;
            case KeyEvent.KEYCODE_BUTTON_L1: return 4;
            case KeyEvent.KEYCODE_BUTTON_R1: return 5;
            case KeyEvent.KEYCODE_BUTTON_L2: return 6;
            case KeyEvent.KEYCODE_BUTTON_R2: return 7;
            case KeyEvent.KEYCODE_BUTTON_SELECT: return 8;
            case KeyEvent.KEYCODE_BUTTON_START: return 9;
            case KeyEvent.KEYCODE_BUTTON_THUMBL: return 10;
            case KeyEvent.KEYCODE_BUTTON_THUMBR: return 11;
            case KeyEvent.KEYCODE_DPAD_UP: return 12;
            case KeyEvent.KEYCODE_DPAD_DOWN: return 13;
            case KeyEvent.KEYCODE_DPAD_LEFT: return 14;
            case KeyEvent.KEYCODE_DPAD_RIGHT: return 15;
            default: return -1;
        }
    }

    @Override
    public boolean dispatchKeyEvent(KeyEvent e) {
        int b = button(e.getKeyCode());
        if (b >= 0 && isPad(e.getDevice())) {
            if (e.getAction() == KeyEvent.ACTION_DOWN) keys |= 1 << b; else keys &= ~(1 << b);
            sendPad();
            return true;
        }
        // Esc do teclado não pode virar também o "voltar" do Android
        if (e.getKeyCode() == KeyEvent.KEYCODE_ESCAPE) { super.dispatchKeyEvent(e); return true; }
        return super.dispatchKeyEvent(e);
    }

    @Override
    public boolean dispatchGenericMotionEvent(MotionEvent e) {
        if ((e.getSource() & InputDevice.SOURCE_JOYSTICK) != InputDevice.SOURCE_JOYSTICK) return super.dispatchGenericMotionEvent(e);
        boolean z = e.getDevice() != null && e.getDevice().getMotionRange(MotionEvent.AXIS_Z) != null;
        axes[0] = e.getAxisValue(MotionEvent.AXIS_X);
        axes[1] = e.getAxisValue(MotionEvent.AXIS_Y);
        axes[2] = e.getAxisValue(z ? MotionEvent.AXIS_Z : MotionEvent.AXIS_RX);
        axes[3] = e.getAxisValue(z ? MotionEvent.AXIS_RZ : MotionEvent.AXIS_RY);
        float hx = e.getAxisValue(MotionEvent.AXIS_HAT_X), hy = e.getAxisValue(MotionEvent.AXIS_HAT_Y);
        hat = (hy < -0.5f ? 1 << 12 : 0) | (hy > 0.5f ? 1 << 13 : 0) | (hx < -0.5f ? 1 << 14 : 0) | (hx > 0.5f ? 1 << 15 : 0);
        float lt = Math.max(e.getAxisValue(MotionEvent.AXIS_LTRIGGER), e.getAxisValue(MotionEvent.AXIS_BRAKE));
        float rt = Math.max(e.getAxisValue(MotionEvent.AXIS_RTRIGGER), e.getAxisValue(MotionEvent.AXIS_GAS));
        triggers = (lt > 0.4f ? 1 << 6 : 0) | (rt > 0.4f ? 1 << 7 : 0);
        sendPad();
        return true;
    }

    @Override public void onBackPressed() { js("nativeBack && window.nativeBack()"); }

    @Override
    public void onWindowFocusChanged(boolean focus) {
        super.onWindowFocusChanged(focus);
        if (focus) getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }

    @Override protected void onPause() { js("nativeHidden && window.nativeHidden(true)"); web.onPause(); super.onPause(); }
    @Override protected void onResume() { super.onResume(); web.onResume(); js("nativeHidden && window.nativeHidden(false)"); }
}
