package io.github.mgalarraga77.recomendados;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.speech.RecognizerIntent;
import android.widget.ImageView;
import org.json.JSONObject;
import java.util.ArrayList;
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
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import android.os.Build;
import android.provider.Settings;
import androidx.core.content.FileProvider;

/** Recomendados para Android TV: la web de la app en pantalla completa, manejada con el mando. */
public class MainActivity extends Activity {
  private static final String HOME = "https://recomendados.github.io/?tv=1";
  private static final String HOST = "recomendados.github.io";
  /** Dirección de la página que se ve ahora: el puente RecTV solo obedece a la propia app, no a webs abiertas desde ella */
  private volatile String curHost = "";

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

  private static final int VOICE = 7;
  private WebView web;
  private FrameLayout root;
  private View splash;
  private boolean loaded;
  private String pendingItem;
  private View fullView;
  private WebChromeClient.CustomViewCallback fullCb;

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    root = new FrameLayout(this);
    root.setBackgroundColor(Color.rgb(21, 19, 31));
    web = new WebView(this);
    root.addView(web, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
    // Pantalla de carga con el logo mientras arranca la web
    ImageView logo = new ImageView(this);
    logo.setImageResource(R.drawable.banner);
    logo.setScaleType(ImageView.ScaleType.CENTER_INSIDE);
    logo.setBackgroundColor(Color.rgb(21, 19, 31));
    int pad = (int) (getResources().getDisplayMetrics().widthPixels * 0.3);
    logo.setPadding(pad, 0, pad, 0);
    splash = logo;
    root.addView(splash, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
    setContentView(root);
    web.postDelayed(this::hideSplash, 8000); // por si la web tarda

    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setDatabaseEnabled(true);
    s.setMediaPlaybackRequiresUserGesture(false);
    s.setCacheMode(WebSettings.LOAD_DEFAULT);
    web.setLayerType(View.LAYER_TYPE_HARDWARE, null);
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
      @Override public void onPageStarted(WebView v, String url, android.graphics.Bitmap icon) { curHost = hostOf(url); }
      @Override public void doUpdateVisitedHistory(WebView v, String url, boolean reload) { curHost = hostOf(url); }
      @Override public void onPageFinished(WebView v, String url) {
        if (url != null && HOST.equals(Uri.parse(url).getHost())) {
          loaded = true;
          web.postDelayed(MainActivity.this::hideSplash, 600);
          if (pendingItem != null) { openItemInWeb(pendingItem); pendingItem = null; }
        }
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
    handleIntent(getIntent());
  }

  private void hideSplash() {
    if (splash == null) return;
    View v = splash; splash = null;
    v.animate().alpha(0f).setDuration(250).withEndAction(() -> root.removeView(v)).start();
  }

  @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); setIntent(i); handleIntent(i); }

  /** recomendados://item/<id> (desde el canal del inicio): abre la ficha de ese título. */
  private void handleIntent(Intent i) {
    Uri d = i == null ? null : i.getData();
    if (d == null || !"recomendados".equals(d.getScheme())) return;
    if ("item".equals(d.getHost()) && d.getLastPathSegment() != null) {
      String id = d.getLastPathSegment();
      if (loaded) openItemInWeb(id); else pendingItem = id;
    }
  }

  private void openItemInWeb(String id) {
    web.evaluateJavascript("window.tvOpenItem&&window.tvOpenItem(" + JSONObject.quote(id) + ")", null);
  }

  /** Búsqueda por voz: lo dicho se escribe en el buscador de la app. */
  private void startVoice() {
    Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
        .putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
        .putExtra(RecognizerIntent.EXTRA_LANGUAGE, "es-ES")
        .putExtra(RecognizerIntent.EXTRA_PROMPT, "¿Qué título buscas?");
    try { startActivityForResult(i, VOICE); } catch (ActivityNotFoundException e) { toast("Esta tele no tiene búsqueda por voz"); }
  }

  @Override protected void onActivityResult(int req, int res, Intent data) {
    super.onActivityResult(req, res, data);
    if (req != VOICE || res != RESULT_OK || data == null) return;
    ArrayList<String> r = data.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
    if (r == null || r.isEmpty()) return;
    web.evaluateJavascript("window.tvSearch&&window.tvSearch(" + JSONObject.quote(r.get(0)) + ")", null);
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
    // Botón de búsqueda / micrófono del mando
    if (k == KeyEvent.KEYCODE_SEARCH || k == KeyEvent.KEYCODE_VOICE_ASSIST) { if (e.getAction() == KeyEvent.ACTION_UP) startVoice(); return true; }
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

  // Si la app no está con ninguno de los nombres conocidos (cada tele y Fire TV usa el suyo), se busca entre las
  // apps instaladas por el nombre que se ve en pantalla
  private static final String[][] LABELS = {
    {"netflix", "netflix"}, {"amazon|prime", "prime video"}, {"disney", "disney"}, {"hbo|max", "^(hbo )?max\\b|hbo max"},
    {"movistar", "movistar"}, {"filmin", "filmin"}, {"skyshowtime", "skyshowtime"}, {"apple", "apple tv"},
    {"youtube", "^youtube$"}, {"rakuten", "rakuten"}, {"atres", "atresplayer"}, {"pluto", "pluto"}, {"crunchyroll", "crunchyroll"},
  };

  private String appFor(String name) {
    String n = name.toLowerCase(Locale.ROOT);
    for (String[] a : APPS) {
      if (!n.matches(".*(" + a[0] + ").*")) continue;
      for (int i = 1; i < a.length; i++) if (installed(a[i])) return a[i];
    }
    return appByLabel(n);
  }

  private String appByLabel(String n) {
    String want = null;
    for (String[] l : LABELS) if (n.matches(".*(" + l[0] + ").*")) { want = l[1]; break; }
    if (want == null) return null;
    java.util.regex.Pattern re = java.util.regex.Pattern.compile(want);
    PackageManager pm = getPackageManager();
    for (String cat : new String[]{Intent.CATEGORY_LEANBACK_LAUNCHER, Intent.CATEGORY_LAUNCHER}) {
      try {
        for (android.content.pm.ResolveInfo r : pm.queryIntentActivities(new Intent(Intent.ACTION_MAIN).addCategory(cat), 0)) {
          String pkg = r.activityInfo.packageName;
          if (pkg.equals(getPackageName())) continue;
          String label = String.valueOf(r.loadLabel(pm)).toLowerCase(Locale.ROOT).trim();
          if (re.matcher(label).find()) return pkg;
        }
      } catch (Exception e) { }
    }
    return null;
  }

  private boolean tryView(Uri u, String pkg) {
    Intent i = new Intent(Intent.ACTION_VIEW, u).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
    if (pkg != null) i.setPackage(pkg);
    try { startActivity(i); return true; } catch (ActivityNotFoundException | SecurityException e) { return false; }
  }

  /** Abre el buscador de la propia app (Movistar Plus+, Netflix, YouTube…) con el título ya escrito, si lo admite */
  private boolean searchIn(String pkg, String title) {
    PackageManager pm = getPackageManager();
    for (String act : new String[]{Intent.ACTION_SEARCH, "com.google.android.gms.actions.SEARCH_ACTION"}) {
      Intent i = new Intent(act).setPackage(pkg).putExtra(android.app.SearchManager.QUERY, title).putExtra("query", title).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
      try {
        if (pm.queryIntentActivities(i, 0).isEmpty()) continue;
        startActivity(i); return true;
      } catch (Exception e) { }
    }
    return false;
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
    if (pkg != null && title != null && !title.isEmpty() && searchIn(pkg, title)) return;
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

  private static String hostOf(String url) {
    try { String h = url == null ? null : Uri.parse(url).getHost(); return h == null ? "" : h; } catch (Exception e) { return ""; }
  }

  /** Funciones que la web de la app puede pedir a la tele. Solo responden si la página es recomendados.github.io. */
  private class Bridge {
    private boolean ours() { return HOST.equals(curHost); }
    @JavascriptInterface public void open(String url, String name, String title) {
      if (!ours()) return;
      runOnUiThread(() -> openTitle(url, name == null ? "" : name, title));
    }
    @JavascriptInterface public String version() { return ours() ? "2" : ""; }
    @JavascriptInterface public void voice() { if (ours()) runOnUiThread(MainActivity.this::startVoice); }
    @JavascriptInterface public void setChannel(String json) { if (ours()) HomeChannel.publish(MainActivity.this, json); }
    /** Versión instalada de la app (número de compilación), para saber si hay una más nueva en tv.json */
    @JavascriptInterface public String appVersion() { return ours() ? String.valueOf(appCode()) : ""; }
    /** Descarga la última versión de recomendados.github.io/tv.apk y abre el instalador de Android */
    @JavascriptInterface public void update() { if (ours()) runOnUiThread(MainActivity.this::startUpdate); }
  }

  private int appCode() {
    try { return getPackageManager().getPackageInfo(getPackageName(), 0).versionCode; } catch (Exception e) { return 0; }
  }

  private static final String APK = "https://recomendados.github.io/tv.apk";
  private volatile boolean updating = false;

  private void startUpdate() {
    // Android 8+: hace falta permitir que esta app instale actualizaciones (una sola vez)
    if (Build.VERSION.SDK_INT >= 26 && !getPackageManager().canRequestPackageInstalls()) {
      toast("Permite «Instalar apps desconocidas» para Recomendados y vuelve a pulsar Actualizar");
      try { startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getPackageName()))); }
      catch (Exception e) { try { startActivity(new Intent(Settings.ACTION_SECURITY_SETTINGS)); } catch (Exception e2) { } }
      return;
    }
    if (updating) return;
    updating = true;
    updState("descargando");
    new Thread(() -> {
      File f = null;
      try {
        File dir = new File(getCacheDir(), "upd"); dir.mkdirs();
        f = new File(dir, "tv.apk");
        HttpURLConnection c = (HttpURLConnection) new URL(APK).openConnection();
        c.setConnectTimeout(15000); c.setReadTimeout(30000); c.setUseCaches(false);
        if (c.getResponseCode() != 200) throw new Exception("HTTP " + c.getResponseCode());
        try (InputStream in = c.getInputStream(); OutputStream out = new FileOutputStream(f)) {
          byte[] b = new byte[16384]; int n; while ((n = in.read(b)) > 0) out.write(b, 0, n);
        }
        final File apk = f;
        runOnUiThread(() -> { updating = false; updState("instalando"); installApk(apk); });
      } catch (Exception e) {
        runOnUiThread(() -> { updating = false; updState("error"); toast("No se pudo descargar la actualización"); });
      }
    }).start();
  }

  private void installApk(File f) {
    try {
      Uri u = FileProvider.getUriForFile(this, getPackageName() + ".files", f);
      Intent i = new Intent(Intent.ACTION_VIEW).setDataAndType(u, "application/vnd.android.package-archive")
          .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
      startActivity(i);
    } catch (Exception e) { updState("error"); toast("No se pudo abrir el instalador"); }
  }

  private void updState(String st) {
    web.evaluateJavascript("window.tvUpdState&&window.tvUpdState(" + JSONObject.quote(st) + ")", null);
  }
}
