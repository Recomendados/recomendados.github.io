package io.github.mgalarraga77.recomendados;

import android.content.Context;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.net.Uri;
import android.os.Build;
import android.util.Log;

import androidx.tvprovider.media.tv.PreviewChannel;
import androidx.tvprovider.media.tv.PreviewChannelHelper;
import androidx.tvprovider.media.tv.PreviewProgram;
import androidx.tvprovider.media.tv.TvContractCompat;

import org.json.JSONArray;
import org.json.JSONObject;

/** Fila «Recomendados» en la pantalla de inicio de Android TV con los títulos pendientes de la lista personal. */
final class HomeChannel {
  private static final String TAG = "RecTV";
  private HomeChannel() {}

  static void publish(Context ctx, String json) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
    new Thread(() -> {
      try { doPublish(ctx.getApplicationContext(), json); } catch (Throwable t) { Log.w(TAG, "canal", t); }
    }).start();
  }

  private static synchronized void doPublish(Context ctx, String json) throws Exception {
    PreviewChannelHelper h = new PreviewChannelHelper(ctx);
    SharedPreferences sp = ctx.getSharedPreferences("canal", Context.MODE_PRIVATE);
    long ch = sp.getLong("id", -1);
    if (ch != -1 && h.getPreviewChannel(ch) == null) ch = -1;
    if (ch == -1) {
      Bitmap logo = BitmapFactory.decodeResource(ctx.getResources(), R.mipmap.ic_launcher);
      PreviewChannel c = new PreviewChannel.Builder()
          .setDisplayName("Recomendados")
          .setDescription("Tus pendientes")
          .setAppLinkIntentUri(Uri.parse("recomendados://home"))
          .setLogo(logo)
          .build();
      ch = h.publishChannel(c);
      sp.edit().putLong("id", ch).apply();
      TvContractCompat.requestChannelBrowsable(ctx, ch); // el primer canal de la app sale solo en el inicio
    }
    // Se rehace la fila entera con la lista actual
    ctx.getContentResolver().delete(TvContractCompat.buildPreviewProgramsUriForChannel(ch), null, null);
    JSONArray a = new JSONArray(json);
    for (int i = 0; i < a.length(); i++) {
      JSONObject o = a.getJSONObject(i);
      String id = o.optString("id"), t = o.optString("t"), p = o.optString("p"), k = o.optString("k");
      if (id.isEmpty() || t.isEmpty()) continue;
      PreviewProgram.Builder b = new PreviewProgram.Builder()
          .setChannelId(ch)
          .setType("serie".equals(k) ? TvContractCompat.PreviewPrograms.TYPE_TV_SERIES : TvContractCompat.PreviewPrograms.TYPE_MOVIE)
          .setTitle(t)
          .setDescription(o.optString("d"))
          .setIntentUri(Uri.parse("recomendados://item/" + Uri.encode(id)))
          .setInternalProviderId(id)
          .setWeight(a.length() - i);
      if (p.startsWith("https://")) b.setPosterArtUri(Uri.parse(p)).setPosterArtAspectRatio(TvContractCompat.PreviewPrograms.ASPECT_RATIO_2_3);
      h.publishPreviewProgram(b.build());
    }
  }
}
