package com.frontiers.worldcommand;

import android.app.Activity;
import android.os.Bundle;
import android.net.Uri;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Arrays;
import java.util.HashSet;
import java.util.Set;

public final class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private static final String ROOT = "/assets/www/";
    private static final String START = "https://" + HOST + ROOT + "index.html?android=1";
    private static final Set<String> FILES = new HashSet<>(Arrays.asList(
        "index.html", "world.js", "emblems.js", "tactics.js", "frontier-ui.js",
        "frontier-ui.css", "manifest.webmanifest", "icon.svg", "sw.js"
    ));
    private WebView web;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri url = request.getUrl();
                if (!"https".equals(url.getScheme()) || !HOST.equals(url.getHost())
                        || url.getPath() == null || !url.getPath().startsWith(ROOT)
                        || !"GET".equals(request.getMethod())) return missing();
                String name = url.getPath().substring(ROOT.length());
                if (!FILES.contains(name)) return missing();
                String mime = name.endsWith(".html") ? "text/html"
                    : name.endsWith(".js") ? "text/javascript"
                    : name.endsWith(".css") ? "text/css"
                    : name.endsWith(".svg") ? "image/svg+xml" : "application/manifest+json";
                try {
                    return new WebResourceResponse(mime, "UTF-8", getAssets().open("www/" + name));
                } catch (IOException e) { return missing(); }
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri url = request.getUrl();
                return !"https".equals(url.getScheme()) || !HOST.equals(url.getHost())
                    || !(ROOT + "index.html").equals(url.getPath());
            }
        });
        setContentView(web);
        web.loadUrl(START);
    }

    private static WebResourceResponse missing() {
        return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found", null,
            new ByteArrayInputStream(new byte[0]));
    }

    @Override public void onBackPressed() {
        if (web == null) { super.onBackPressed(); return; }
        web.evaluateJavascript("Boolean(window.FrontiersHost && window.FrontiersHost.back())", result -> {
            if (!"true".equals(result)) super.onBackPressed();
        });
    }

    @Override protected void onPause() {
        if (web != null) {
            web.evaluateJavascript("window.FrontiersHost && window.FrontiersHost.pause()", null);
            web.onPause();
        }
        super.onPause();
    }

    @Override protected void onResume() {
        super.onResume();
        if (web != null) web.onResume();
    }

    @Override protected void onDestroy() {
        if (web != null) {
            if (web.getParent() instanceof android.view.ViewGroup) {
                ((android.view.ViewGroup) web.getParent()).removeView(web);
            }
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }
}
