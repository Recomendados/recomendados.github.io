package io.github.mgalarraga77.recomendados;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.view.KeyEvent;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;

import java.util.Locale;

/** Recomendados para Android TV: la web de la app en pantalla completa, manejada con el mando. */
public class MainActivity extends Activity {
  private static final String HOME = "https://mgalarraga77.github.io/recomendados/?tv=1";
  private static final String HOST = "mgalarraga77.github.io";

  // Apps de cada plataforma: primero la de tele, luego la de móvil
  private static final String[][] APPS = {
    {"netflix", "com.netflix.ninja", "com.netflix.mediaclient"},
    {"amazon|prime", "com.amazon.amazonvideo.livingroom", "com.amazon.avod.thirdpartyclient"},
    {"disney", "com.disney.disneyplus"},
    {"hbo|max", "com.wbd.stream"},
    {"movistar", "es.plus.yomvi", "es.movistarplus.androidtv"},
    {"filmin", "com.filmin.androidtv", "com.filmin.filmin"},
    {"skyshowtime", "com.skyshowtime.skyshowtime.google"},
    {"apple", "com.apple.atve.androidtv.appletv"},
    {"youtube", "com.google.android.youtube.tv", "com.google.android.youtube"},
    {"rakuten", "tv.wuaki.apptv", "tv.wuaki"},
    {"atres", "com.a3.sgt"},
    {"pluto", "tv.pluto.android"},
    {"crunchyroll", "com.crunchyroll.crunchyroid"},
  };

  private WebView web;
  private FrameLayout root;
  private View fullView;
  private WebChromeClient.CustomViewCallback fullCb;

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    root = new FrameLayout(this);
    root.setBackgroundColor(Color.rgb(21, 19, 31));
    web = new WebView(this);
    root.addView(web, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
    setContentView(root);

    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setDatabaseEnabled(true);
    s.setMediaPlaybackRequiresUserGesture(false);
    s.setUserAgentString(s.getUserAgentString() + " RecomendadosTV/1");
    CookieManager.getInstance().setAcceptThirdPartyCookies(web, true);
    web.setBackgroundColor(Color.rgb(21, 19, 31));
    web.addJavascriptInterface(new Bridge(), "RecTV");
    web.setWebViewClient(new WebViewClient() {
      @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
        Uri u = r.getUrl();
        String sc = u.getScheme() == null ? "" : u.getScheme();
        if (sc.equals("intent")) { openIntentUri(u.toString()); return true; }
        if (!sc.startsWith("http")) { tryView(u, null); return true; }
        return false; // las demás páginas se abren dentro (Atrás vuelve)
      }
    });
    web.setWebChromeClient(new WebChromeClient() {
      @Override public void onShowCustomView(View view, CustomViewCallback cb) {
        if (fullView != null) { cb.onCustomViewHidden(); return; }
        fullView = view; fullCb = cb;
        root.addView(view, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        web.setVisibility(View.GONE);
      }
      @Override public void onHideCustomView() { exitFull(); }
    });
    if (b != null) web.restoreState(b); else web.loadUrl(HOME);
  }

  private void exitFull() {
    if (fullView == null) return;
    root.removeView(fullView); fullView = null;
    web.setVisibility(View.VISIBLE);
    if (fullCb != null) fullCb.onCustomViewHidden();
    fullCb = null;
  }

  @Override protected void onSaveInstanceState(Bundle o) { super.onSaveInstanceState(o); web.saveState(o); }

  @Override public boolean dispatchKeyEvent(KeyEvent e) {
    int k = e.getKeyCode();
    if ((k == KeyEvent.KEYCODE_BACK || k == KeyEvent.KEYCODE_ESCAPE) && e.getAction() == KeyEvent.ACTION_UP) { back(); return true; }
    if (k == KeyEvent.KEYCODE_BACK || k == KeyEvent.KEYCODE_ESCAPE) return true;
    return super.dispatchKeyEvent(e);
  }

  /** Atrás: cierra la ficha o lo que haya abierto; si no hay nada, vuelve a la página anterior o sale. */
  private void back() {
    if (fullView != null) { exitFull(); return; }
    String url = web.getUrl();
    if (url != null && !HOST.equals(Uri.parse(url).getHost())) { if (web.canGoBack()) web.goBack(); else web.loadUrl(HOME); return; }
    web.evaluateJavascript("(window.tvBack&&window.tvBack())?'1':'0'", v -> {
      if (v != null && v.contains("1")) return;
      if (web.canGoBack()) web.goBack(); else finish();
    });
  }

  private boolean installed(String pkg) {
    PackageManager pm = getPackageManager();
    try { pm.getPackageInfo(pkg, 0); return true; } catch (PackageManager.NameNotFoundException e) { return false; }
  }

  private String appFor(String name) {
    String n = name.toLowerCase(Locale.ROOT);
    for (String[] a : APPS) {
      if (!n.matches(".*(" + a[0] + ").*")) continue;
      for (int i = 1; i < a.length; i++) if (installed(a[i])) return a[i];
    }
    return null;
  }

  private boolean tryView(Uri u, String pkg) {
    Intent i = new Intent(Intent.ACTION_VIEW, u).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
    if (pkg != null) i.setPackage(pkg);
    try { startActivity(i); return true; } catch (ActivityNotFoundException | SecurityException e) { return false; }
  }

  private boolean launch(String pkg) {
    PackageManager pm = getPackageManager();
    Intent i = pm.getLeanbackLaunchIntentForPackage(pkg);
    if (i == null) i = pm.getLaunchIntentForPackage(pkg);
    if (i == null) return false;
    try { startActivity(i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); return true; } catch (ActivityNotFoundException e) { return false; }
  }

  private void toast(String m) { Toast.makeText(this, m, Toast.LENGTH_LONG).show(); }

  /** Abre el título en la app de la plataforma: en su ficha si hay enlace directo; si no, la app y un aviso. */
  private void openTitle(String url, String name, String title) {
    String pkg = appFor(name);
    Uri u = url == null || url.isEmpty() ? null : Uri.parse(url);
    if (u != null && pkg != null && tryView(u, pkg)) return;
    if (u != null && pkg == null && tryView(u, null)) return;
    if (pkg != null && launch(pkg)) { if (title != null && !title.isEmpty()) toast("Busca «" + title + "» en " + name); return; }
    toast("No encuentro la app de " + name + " en esta tele");
  }

  /** Enlaces intent:// de la web (los del móvil): se intenta abrir lo que indican. */
  private void openIntentUri(String s) {
    try {
      Intent i = Intent.parseUri(s, Intent.URI_INTENT_SCHEME);
      i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
      i.setComponent(null); i.setSelector(null);
      startActivity(i);
    } catch (Exception e) { toast("No se pudo abrir"); }
  }

  private class Bridge {
    @JavascriptInterface public void open(String url, String name, String title) {
      runOnUiThread(() -> openTitle(url, name == null ? "" : name, title));
    }
    @JavascriptInterface public String version() { return "1"; }
  }
}
