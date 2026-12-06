package com.streetchampions.game;

import android.app.Activity;
import android.content.res.AssetManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.FilterInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.HashMap;
import java.util.Map;

/* Abre o jogo (assets/www) num WebView em tela cheia e na horizontal.
   Os arquivos são servidos por uma origem https local, para que localStorage
   (progresso salvo) e o canvas funcionem como num navegador. */
public class MainActivity extends Activity {
    private static final String HOST = "appassets.local";
    private WebView web;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        requestWindowFeature(Window.FEATURE_NO_TITLE);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_FULLSCREEN | WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT >= 28) {
            try { // layoutInDisplayCutoutMode = SHORT_EDGES (API 28), via reflexão
                WindowManager.LayoutParams lp = getWindow().getAttributes();
                lp.getClass().getField("layoutInDisplayCutoutMode").setInt(lp, 1);
                getWindow().setAttributes(lp);
            } catch (Exception ignored) { }
        }
        web = new WebView(this);
        web.setBackgroundColor(Color.BLACK);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setLoadWithOverviewMode(true);
        s.setUseWideViewPort(true);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setCacheMode(WebSettings.LOAD_NO_CACHE);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
                return serve(req.getUrl(), req.getRequestHeaders());
            }
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                return !HOST.equals(Uri.parse(url).getHost());
            }
        });
        setContentView(web);
        hideBars();
        if (state != null) web.restoreState(state);
        else web.loadUrl("https://" + HOST + "/index.html");
    }

    private WebResourceResponse serve(Uri uri, Map<String, String> headers) {
        if (!HOST.equals(uri.getHost())) return null;
        String path = uri.getPath();
        if (path == null || path.equals("/")) path = "/index.html";
        try {
            AssetManager am = getAssets();
            if (path.endsWith(".mp4")) return serveMedia(am, path, headers);
            InputStream in = am.open("www" + path);
            return new WebResourceResponse(mime(path), mime(path).startsWith("text") || path.endsWith(".js") || path.endsWith(".json") ? "UTF-8" : null, in);
        } catch (Exception e) {
            return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found", null, null);
        }
    }

    /* Vídeo: o player do WebView pede pedaços do arquivo (Range) para tocar, repetir e pular; responde com 206. */
    private WebResourceResponse serveMedia(AssetManager am, String path, Map<String, String> headers) throws IOException {
        long total = am.openFd("www" + path).getLength();   // mp4 fica sem compressão no APK (aapt -0 mp4)
        long start = 0, end = total - 1;
        String range = null;
        if (headers != null) for (Map.Entry<String, String> e : headers.entrySet()) if ("range".equalsIgnoreCase(e.getKey())) range = e.getValue();
        if (range != null && range.startsWith("bytes=")) {
            String[] r = range.substring(6).split("-", -1);
            try {
                if (r[0].length() > 0) start = Long.parseLong(r[0].trim());
                if (r.length > 1 && r[1].trim().length() > 0) end = Math.min(total - 1, Long.parseLong(r[1].trim()));
            } catch (NumberFormatException ignored) { start = 0; end = total - 1; }
        }
        InputStream in = am.open("www" + path);
        long skip = start; while (skip > 0) { long k = in.skip(skip); if (k <= 0) break; skip -= k; }
        final long len = end - start + 1;
        InputStream body = new FilterInputStream(in) {
            long left = len;
            @Override public int read() throws IOException { if (left <= 0) return -1; int b = super.read(); if (b >= 0) left--; return b; }
            @Override public int read(byte[] b, int off, int n) throws IOException {
                if (left <= 0) return -1; int k = super.read(b, off, (int) Math.min(n, left)); if (k > 0) left -= k; return k; }
        };
        Map<String, String> h = new HashMap<>();
        h.put("Accept-Ranges", "bytes");
        h.put("Content-Length", String.valueOf(len));
        if (range != null) h.put("Content-Range", "bytes " + start + "-" + end + "/" + total);
        return new WebResourceResponse("video/mp4", null, range != null ? 206 : 200, range != null ? "Partial Content" : "OK", h, body);
    }

    private static String mime(String p) {
        p = p.toLowerCase();
        if (p.endsWith(".html")) return "text/html";
        if (p.endsWith(".js")) return "application/javascript";
        if (p.endsWith(".css")) return "text/css";
        if (p.endsWith(".json")) return "application/json";
        if (p.endsWith(".png")) return "image/png";
        if (p.endsWith(".jpg") || p.endsWith(".jpeg")) return "image/jpeg";
        if (p.endsWith(".webp")) return "image/webp";
        if (p.endsWith(".mp3")) return "audio/mpeg";
        if (p.endsWith(".ogg")) return "audio/ogg";
        if (p.endsWith(".wav")) return "audio/wav";
        if (p.endsWith(".mp4")) return "video/mp4";
        return "application/octet-stream";
    }

    @SuppressWarnings("deprecation")
    private void hideBars() {
        web.setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
            | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
            | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
    }

    @Override public void onWindowFocusChanged(boolean f) { super.onWindowFocusChanged(f); if (f) hideBars(); }
    @Override protected void onPause() { super.onPause(); web.onPause(); web.pauseTimers(); }
    @Override protected void onResume() { super.onResume(); web.onResume(); web.resumeTimers(); hideBars(); }
    @Override protected void onSaveInstanceState(Bundle out) { super.onSaveInstanceState(out); web.saveState(out); }
    @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }

    // botão voltar do Android: pausa a luta ou volta no menu (tratado pelo jogo)
    @Override
    public void onBackPressed() {
        web.evaluateJavascript("(function(){try{if(SC.Game.scene==='fight'){SC.Menus.pause();return 'ok';}" +
            "var b=document.querySelector('#ui .btn.back');if(b){b.click();return 'ok';}return 'exit';}catch(e){return 'exit';}})()",
            new android.webkit.ValueCallback<String>() {
                @Override public void onReceiveValue(String value) { if (value != null && value.contains("exit")) finish(); }
            });
    }
}
