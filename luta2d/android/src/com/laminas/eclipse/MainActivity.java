package com.laminas.eclipse;

import android.app.Activity;
import android.os.Build;
import android.os.Bundle;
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
public class MainActivity extends Activity {
    private WebView web;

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
        if (web != null) web.destroy();
        super.onDestroy();
    }
}
