package com.laminas.eclipse;

import android.app.Activity;
import android.os.Build;
import android.content.Context;
import android.hardware.input.InputManager;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.view.InputDevice;
import android.view.KeyEvent;
import android.view.MotionEvent;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

/** Abre o jogo (assets/www/index.html) em uma WebView em tela cheia, na horizontal. */
public class MainActivity extends Activity implements InputManager.InputDeviceListener {
    private WebView web;
    /** slots de controle: posição = slot (0 = Jogador 1, 1 = Jogador 2...), valor = deviceId ou -1 */
    private final java.util.ArrayList<Integer> slots = new java.util.ArrayList<Integer>();
    private final float[][] eixos = new float[8][2];
    private final boolean[][] gatilhos = new boolean[8][2];
    private final int[][] hat = new int[8][2];
    private InputManager gerenciadorEntrada;
    private Rede rede;

    // Botão "voltar" do Android: pausa a luta, volta nos menus ou sai na tela inicial.
    private static final String JS_VOLTAR =
        "(function(){var M=window.G&&G.menus;if(!M)return 'sair';"
        + "if(G.batalha&&!G.pausado){M.pausar();return 'ok';}"
        + "if(M.tela==='pausa'){M.continuar();return 'ok';}"
        + "if(M.tela==='cena'&&M.cenaAtiva){M.cenaAtiva.fim();return 'ok';}"
        + "if(M.tela==='titulo'||!M.tela)return 'sair';"
        + "if(M.tela==='resultado'||M.tela==='vs'||M.tela==='carregando')return 'ok';"
        + "M.voltar();return 'ok';})()";

    @Override
    protected void onCreate(Bundle estado) {
        super.onCreate(estado);
        requestWindowFeature(Window.FEATURE_NO_TITLE);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_FULLSCREEN
            | WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT >= 28) {
            WindowManager.LayoutParams lp = getWindow().getAttributes();
            lp.layoutInDisplayCutoutMode = 1; // LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES
            getWindow().setAttributes(lp);
        }

        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setDisplayZoomControls(false);
        s.setUseWideViewPort(true);
        s.setLoadWithOverviewMode(true);
        web.setBackgroundColor(0xFF07060C);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setVerticalScrollBarEnabled(false);
        web.setHorizontalScrollBarEnabled(false);
        web.setLayerType(View.LAYER_TYPE_HARDWARE, null);
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, String url) {
                return !url.startsWith("file:///android_asset/");
            }
        });
        web.addJavascriptInterface(new Ponte(), "LaminasApp");
        rede = new Rede(new Rede.Ouvinte() {
            @Override public void aoReceber(final String js) {
                runOnUiThread(new Runnable() { @Override public void run() { if (web != null) web.evaluateJavascript(js, null); } });
            }
        });
        gerenciadorEntrada = (InputManager) getSystemService(Context.INPUT_SERVICE);
        if (gerenciadorEntrada != null) gerenciadorEntrada.registerInputDeviceListener(this, new Handler(Looper.getMainLooper()));
        setContentView(web);
        imersivo();
        if (estado != null) web.restoreState(estado);
        else web.loadUrl("file:///android_asset/www/index.html");
    }

    /** Funções do app chamadas pelo jogo (opção "Sair do jogo" do menu principal). */
    public class Ponte {
        @JavascriptInterface
        public void sair() {
            runOnUiThread(new Runnable() { @Override public void run() { finish(); } });
        }

        /** Vibra o controle (gamepad) do slot indicado, se ele tiver motor de vibração. */
        @JavascriptInterface
        public void vibrarControle(final int slot, final int ms, final int forca) {
            runOnUiThread(new Runnable() { @Override public void run() { vibrarSlot(slot, ms, forca); } });
        }

        // ---- multiplayer local (Wi-Fi) ----
        @JavascriptInterface public String redeIp() { return Rede.ipLocal(); }
        @JavascriptInterface public boolean redeCriarSala(int porta) { return rede.criarSala(porta); }
        @JavascriptInterface public void redeEntrar(String ip, int porta) { rede.entrar(ip, porta); }
        @JavascriptInterface public void redeEnviar(String msg) { rede.enviar(msg); }
        @JavascriptInterface public void redeFechar() { rede.fechar(); }
    }

    /* ---------------- Controle (gamepad Bluetooth/USB) ---------------- */
    private static boolean ehControle(InputDevice d) {
        if (d == null || d.isVirtual()) return false;
        int f = d.getSources();
        return (f & InputDevice.SOURCE_GAMEPAD) == InputDevice.SOURCE_GAMEPAD
            || (f & InputDevice.SOURCE_JOYSTICK) == InputDevice.SOURCE_JOYSTICK;
    }

    private int slotDe(int deviceId, boolean criar) {
        int i = slots.indexOf(deviceId);
        if (i >= 0 || !criar) return i;
        i = slots.indexOf(-1);
        if (i < 0) { if (slots.size() >= 8) return -1; slots.add(deviceId); i = slots.size() - 1; }
        else slots.set(i, deviceId);
        InputDevice d = InputDevice.getDevice(deviceId);
        js("G.entrada.padNativoConexao(" + i + ",true," + textoJs(d != null ? d.getName() : "") + ")");
        return i;
    }

    private static String textoJs(String s) {
        StringBuilder b = new StringBuilder("'");
        for (char c : s.toCharArray()) {
            if (c == '\\' || c == '\'') b.append('\\').append(c);
            else if (c < 32 || c == '<' || c == '>') b.append(' ');
            else b.append(c);
        }
        return b.append("'").toString();
    }

    private void js(String codigo) {
        if (web != null) web.evaluateJavascript("if(window.G&&G.entrada&&G.entrada.padNativoBotao){" + codigo + "}", null);
    }

    /** Converte o código de tecla do Android para o índice "standard" da Gamepad API. */
    private static int botaoPadrao(int k) {
        switch (k) {
            case KeyEvent.KEYCODE_BUTTON_A: return 0;
            case KeyEvent.KEYCODE_BUTTON_B: return 1;
            case KeyEvent.KEYCODE_BUTTON_X: return 2;
            case KeyEvent.KEYCODE_BUTTON_Y: return 3;
            case KeyEvent.KEYCODE_BUTTON_L1: return 4;
            case KeyEvent.KEYCODE_BUTTON_R1: return 5;
            case KeyEvent.KEYCODE_BUTTON_L2: return 6;
            case KeyEvent.KEYCODE_BUTTON_R2: return 7;
            case KeyEvent.KEYCODE_BUTTON_SELECT: case KeyEvent.KEYCODE_BACK: return 8;
            case KeyEvent.KEYCODE_BUTTON_START: case KeyEvent.KEYCODE_MENU: return 9;
            case KeyEvent.KEYCODE_BUTTON_THUMBL: return 10;
            case KeyEvent.KEYCODE_BUTTON_THUMBR: return 11;
            case KeyEvent.KEYCODE_DPAD_UP: return 12;
            case KeyEvent.KEYCODE_DPAD_DOWN: return 13;
            case KeyEvent.KEYCODE_DPAD_LEFT: return 14;
            case KeyEvent.KEYCODE_DPAD_RIGHT: return 15;
            case KeyEvent.KEYCODE_BUTTON_MODE: return 16;
            case KeyEvent.KEYCODE_DPAD_CENTER: case KeyEvent.KEYCODE_BUTTON_C: return 0;
            case KeyEvent.KEYCODE_BUTTON_Z: return 3;
            default: return -1;
        }
    }

    @Override
    public boolean dispatchKeyEvent(KeyEvent e) {
        InputDevice d = e.getDevice();
        if (ehControle(d) && (e.getAction() == KeyEvent.ACTION_DOWN || e.getAction() == KeyEvent.ACTION_UP)) {
            int b = botaoPadrao(e.getKeyCode());
            if (b >= 0) {
                if (e.getRepeatCount() == 0) {
                    int s = slotDe(e.getDeviceId(), true);
                    if (s >= 0) js("G.entrada.padNativoBotao(" + s + "," + b + "," + (e.getAction() == KeyEvent.ACTION_DOWN) + ")");
                }
                return true;
            }
        }
        return super.dispatchKeyEvent(e);
    }

    private static float eixo(MotionEvent e, InputDevice d, int a) {
        InputDevice.MotionRange r = d.getMotionRange(a, e.getSource());
        if (r == null) return 0;
        float v = e.getAxisValue(a);
        return Math.abs(v) > Math.max(r.getFlat(), 0.12f) ? v : 0;
    }

    @Override
    public boolean dispatchGenericMotionEvent(MotionEvent e) {
        InputDevice d = e.getDevice();
        if (ehControle(d) && (e.getSource() & InputDevice.SOURCE_JOYSTICK) == InputDevice.SOURCE_JOYSTICK
                && e.getAction() == MotionEvent.ACTION_MOVE) {
            int s = slotDe(e.getDeviceId(), true);
            if (s < 0 || s >= 8) return true;
            float x = eixo(e, d, MotionEvent.AXIS_X), y = eixo(e, d, MotionEvent.AXIS_Y);
            if (Math.abs(x - eixos[s][0]) > 0.08f || Math.abs(y - eixos[s][1]) > 0.08f || (x == 0) != (eixos[s][0] == 0) || (y == 0) != (eixos[s][1] == 0)) {
                eixos[s][0] = x; eixos[s][1] = y;
                js("G.entrada.padNativoEixos(" + s + "," + x + "," + y + ")");
            }
            // direcional que chega como eixo (HAT) em muitos controles Bluetooth
            int hx = Math.round(e.getAxisValue(MotionEvent.AXIS_HAT_X)), hy = Math.round(e.getAxisValue(MotionEvent.AXIS_HAT_Y));
            if (hx != hat[s][0]) {
                if (hat[s][0] != 0) js("G.entrada.padNativoBotao(" + s + "," + (hat[s][0] < 0 ? 14 : 15) + ",false)");
                if (hx != 0) js("G.entrada.padNativoBotao(" + s + "," + (hx < 0 ? 14 : 15) + ",true)");
                hat[s][0] = hx;
            }
            if (hy != hat[s][1]) {
                if (hat[s][1] != 0) js("G.entrada.padNativoBotao(" + s + "," + (hat[s][1] < 0 ? 12 : 13) + ",false)");
                if (hy != 0) js("G.entrada.padNativoBotao(" + s + "," + (hy < 0 ? 12 : 13) + ",true)");
                hat[s][1] = hy;
            }
            // gatilhos analógicos (LT/RT)
            float lt = Math.max(e.getAxisValue(MotionEvent.AXIS_LTRIGGER), e.getAxisValue(MotionEvent.AXIS_BRAKE));
            float rt = Math.max(e.getAxisValue(MotionEvent.AXIS_RTRIGGER), e.getAxisValue(MotionEvent.AXIS_GAS));
            boolean l = lt > 0.5f, r = rt > 0.5f;
            if (l != gatilhos[s][0]) { gatilhos[s][0] = l; js("G.entrada.padNativoBotao(" + s + ",6," + l + ")"); }
            if (r != gatilhos[s][1]) { gatilhos[s][1] = r; js("G.entrada.padNativoBotao(" + s + ",7," + r + ")"); }
            return true;
        }
        return super.dispatchGenericMotionEvent(e);
    }

    @SuppressWarnings("deprecation")
    private void vibrarSlot(int slot, int ms, int forca) {
        if (slot < 0 || slot >= slots.size() || slots.get(slot) < 0) return;
        InputDevice d = InputDevice.getDevice(slots.get(slot));
        if (d == null) return;
        try {
            Vibrator v = d.getVibrator();
            if (v == null || !v.hasVibrator()) return;
            ms = Math.max(10, Math.min(ms, 1500));
            if (Build.VERSION.SDK_INT >= 26) v.vibrate(VibrationEffect.createOneShot(ms, Math.max(1, Math.min(forca, 255))));
            else v.vibrate(ms);
        } catch (Exception ignorado) { /* controle sem vibração */ }
    }

    @Override public void onInputDeviceAdded(int id) {
        if (ehControle(InputDevice.getDevice(id))) slotDe(id, true);
    }
    @Override public void onInputDeviceChanged(int id) { }
    @Override public void onInputDeviceRemoved(int id) {
        int s = slots.indexOf(id);
        if (s >= 0) {
            slots.set(s, -1);
            if (s < 8) { eixos[s][0] = eixos[s][1] = 0; hat[s][0] = hat[s][1] = 0; gatilhos[s][0] = gatilhos[s][1] = false; }
            js("G.entrada.padNativoConexao(" + s + ",false,'')");
        }
    }

    private void imersivo() {
        getWindow().getDecorView().setSystemUiVisibility(
            View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
            | View.SYSTEM_UI_FLAG_FULLSCREEN
            | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
            | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
            | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
            | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN);
    }

    @Override
    public void onWindowFocusChanged(boolean foco) {
        super.onWindowFocusChanged(foco);
        if (foco) imersivo();
    }

    @Override
    protected void onSaveInstanceState(Bundle estado) {
        super.onSaveInstanceState(estado);
        web.saveState(estado);
    }

    @Override
    protected void onPause() {
        web.evaluateJavascript("if(window.G&&G.batalha&&!G.pausado)G.menus.pausar();if(window.G&&G.audio)G.audio.pausar(true);", null);
        web.onPause();
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
        imersivo();
    }

    @Override
    public void onBackPressed() {
        web.evaluateJavascript(JS_VOLTAR, new ValueCallback<String>() {
            @Override
            public void onReceiveValue(String r) {
                if (r == null || r.contains("sair")) finish();
            }
        });
    }

    @Override
    protected void onDestroy() {
        if (gerenciadorEntrada != null) gerenciadorEntrada.unregisterInputDeviceListener(this);
        if (rede != null) rede.fechar();
        if (web != null) web.destroy();
        super.onDestroy();
    }
}
