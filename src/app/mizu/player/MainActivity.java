package app.mizu.player;

import android.app.Activity;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.media.MediaMetadata;
import android.media.session.MediaSession;
import android.media.session.PlaybackState;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** Hüllt die Web-Oberfläche (assets/index.html) in eine WebView und stellt Downloads bereit. */
public class MainActivity extends Activity {
    WebView w;
    static MainActivity inst;
    /** System-MediaSession: Sperrbildschirm, Benachrichtigung und Kopfhörertasten. */
    static MediaSession session;
    static String lastTitle = "Mizu", lastArtist = "Bereit";

    /** Tasten der Benachrichtigung -> JavaScript (nCtl). */
    static void ctl(final String cmd) {
        if (inst == null) return;
        inst.w.post(new Runnable() { public void run() { inst.w.evaluateJavascript("window.nCtl&&nCtl('" + cmd + "')", null); } });
    }

    /** Brücke zwischen JavaScript (window.Android) und Android. */
    class Bridge {
        final ExecutorService ex = Executors.newSingleThreadExecutor();

        File folder() { File d = new File(getFilesDir(), "offline"); d.mkdirs(); return d; }
        String san(String s) { return s == null ? "" : s.replaceAll("[^A-Za-z0-9._-]", ""); }
        void js(final String code) {
            w.post(new Runnable() { public void run() { w.evaluateJavascript(code, null); } });
        }

        @JavascriptInterface public void track(String title, String artist) {
            PlayService.title = title; PlayService.artist = artist; PlayService.playing = true;
            PlayService.refresh(getApplicationContext());
        }
        /** Titel/Interpret/Album für Sperrbildschirm + Mediensteuerung. */
        @JavascriptInterface public void meta(String title, String artist, String album) {
            lastTitle = title == null ? "" : title;
            lastArtist = artist == null ? "" : artist;
            MediaMetadata.Builder mb = new MediaMetadata.Builder()
                .putText(MediaMetadata.METADATA_KEY_TITLE, lastTitle)
                .putText(MediaMetadata.METADATA_KEY_ARTIST, lastArtist);
            if (album != null && album.length() > 0) mb.putText(MediaMetadata.METADATA_KEY_ALBUM, album);
            try { if (session != null) session.setMetadata(mb.build()); } catch (Exception e) { }
        }
        /** Cover (als URL) laden und der MediaSession als Albumbild geben. */
        @JavascriptInterface public void art(final String url) {
            if (url == null || url.length() < 5) return;
            ex.execute(new Runnable() { public void run() {
                try {
                    HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
                    c.setConnectTimeout(10000); c.setReadTimeout(15000);
                    if (c.getResponseCode() != 200) return;
                    Bitmap bm = BitmapFactory.decodeStream(c.getInputStream());
                    if (bm == null || session == null) return;
                    session.setMetadata(new MediaMetadata.Builder()
                        .putText(MediaMetadata.METADATA_KEY_TITLE, lastTitle)
                        .putText(MediaMetadata.METADATA_KEY_ARTIST, lastArtist)
                        .putBitmap(MediaMetadata.METADATA_KEY_ALBUM_ART, bm)
                        .build());
                } catch (Exception e) { }
            }});
        }
        @JavascriptInterface public void playing(boolean p) {
            PlayService.playing = p;
            if (session != null) try {
                session.setPlaybackState(new PlaybackState.Builder()
                    .setActions(PlaybackState.ACTION_PLAY | PlaybackState.ACTION_PAUSE
                        | PlaybackState.ACTION_PLAY_PAUSE | PlaybackState.ACTION_SKIP_TO_NEXT
                        | PlaybackState.ACTION_SKIP_TO_PREVIOUS)
                    .setState(p ? PlaybackState.STATE_PLAYING : PlaybackState.STATE_PAUSED,
                        PlaybackState.PLAYBACK_POSITION_UNKNOWN, 1f)
                    .build());
            } catch (Exception e) { }
            PlayService.refresh(getApplicationContext());
        }
        @JavascriptInterface public String dir() { return "file://" + folder().getAbsolutePath() + "/"; }
        @JavascriptInterface public String list() {
            StringBuilder b = new StringBuilder("[");
            String[] n = folder().list();
            if (n != null) for (String x : n) {
                if (x.endsWith(".part")) continue;
                if (b.length() > 1) b.append(',');
                b.append('"').append(x).append('"');
            }
            return b.append(']').toString();
        }
        @JavascriptInterface public long size() {
            long t = 0; File[] f = folder().listFiles();
            if (f != null) for (File x : f) t += x.length();
            return t;
        }
        @JavascriptInterface public void rm(String n) { new File(folder(), san(n)).delete(); }
        @JavascriptInterface public void clear() {
            File[] f = folder().listFiles();
            if (f != null) for (File x : f) x.delete();
        }
        /** Lädt Titel (und Cover) nacheinander in den privaten App-Speicher. */
        @JavascriptInterface public void dl(String id0, final String url, String ext0, final String cov, String cid0) {
            final String id = san(id0), ext = san(ext0), cid = san(cid0);
            ex.execute(new Runnable() { public void run() {
                try {
                    if (cov.length() > 0 && cid.length() > 0) {
                        File cf = new File(folder(), "cov_" + cid + ".jpg");
                        if (!cf.exists()) get(cov, cf, null);
                    }
                    boolean ok = get(url, new File(folder(), id + "." + ext), id);
                    js("nDl('" + id + "'," + (ok ? 100 : -1) + ")");
                } catch (Exception e) { js("nDl('" + id + "',-1)"); }
            }});
        }

        boolean get(String u, File out, String id) {
            File tmp = new File(out.getPath() + ".part");
            try {
                HttpURLConnection c = (HttpURLConnection) new URL(u).openConnection();
                c.setConnectTimeout(15000); c.setReadTimeout(30000);
                if (c.getResponseCode() != 200) return false;
                int len = c.getContentLength();
                InputStream in = c.getInputStream();
                FileOutputStream fo = new FileOutputStream(tmp);
                byte[] buf = new byte[32768]; int n, last = -1; long t = 0;
                while ((n = in.read(buf)) > 0) {
                    fo.write(buf, 0, n); t += n;
                    if (id != null && len > 0) {
                        int p = (int) (t * 99 / len);
                        if (p != last && p % 10 == 0) { last = p; js("nDl('" + id + "'," + p + ")"); }
                    }
                }
                fo.close(); in.close();
                return tmp.renameTo(out);
            } catch (Exception e) { tmp.delete(); return false; }
        }
    }

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        inst = this;
        w = new WebView(this);
        setContentView(w);
        w.setBackgroundColor(0xFF09100C);
        WebSettings s = w.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(true);
        // Erlaubt der lokalen Seite Anfragen an deinen Navidrome-Server ohne CORS-Einstellungen
        s.setAllowFileAccessFromFileURLs(true);
        s.setAllowUniversalAccessFromFileURLs(true);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);
        w.addJavascriptInterface(new Bridge(), "Android");
        w.setWebViewClient(new WebViewClient());
        w.setWebChromeClient(new WebChromeClient());
        w.loadUrl("file:///android_asset/index.html");
        if (session == null) {
            session = new MediaSession(this, "Mizu");
            session.setCallback(new MediaSession.Callback() {
                // void-Variante: passt auf alter android.jar (API 23) und wird
                // auf neueren APIs weiterhin korrekt aufgerufen
                @Override public void onPlay() { ctl("play"); }
                @Override public void onPause() { ctl("pause"); }
                @Override public void onSkipToNext() { ctl("next"); }
                @Override public void onSkipToPrevious() { ctl("prev"); }
            });
            session.setActive(true);
        }
        PlayService.start(this);
    }

    // Zurück-Taste: erst Fenster der Oberfläche schließen, sonst in den Hintergrund
    @Override public void onBackPressed() {
        w.evaluateJavascript("window.nBack?nBack():false", new ValueCallback<String>() {
            public void onReceiveValue(String v) { if (!"true".equals(v)) moveTaskToBack(true); }
        });
    }
}
