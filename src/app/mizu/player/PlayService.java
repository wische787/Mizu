package app.mizu.player;

import android.app.Notification;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.os.IBinder;

/** Vordergrunddienst: hält die App am Leben und zeigt Titel + Steuerung (Zurück, Play/Pause, Weiter). */
public class PlayService extends Service {
    static String title = "Mizu", artist = "Bereit";
    static boolean playing = false;

    static void start(Context c) { send(c, true); }
    static void refresh(Context c) { send(c, false); }

    static void send(Context c, boolean fg) {
        Intent i = new Intent(c, PlayService.class);
        try {
            if (fg && Build.VERSION.SDK_INT >= 26)
                Context.class.getMethod("startForegroundService", Intent.class).invoke(c, i);
            else c.startService(i);
        } catch (Exception e) { try { c.startService(i); } catch (Exception x) { } }
    }

    @Override public IBinder onBind(Intent i) { return null; }

    PendingIntent act(String cmd, int code) {
        return PendingIntent.getBroadcast(this, code, new Intent(this, Ctl.class).setAction(cmd), PendingIntent.FLAG_UPDATE_CURRENT);
    }

    @Override public int onStartCommand(Intent i, int flags, int id) {
        try {
            NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
            Notification.Builder b;
            if (Build.VERSION.SDK_INT >= 26) {
                Class<?> c = Class.forName("android.app.NotificationChannel");
                Object ch = c.getConstructor(String.class, CharSequence.class, int.class).newInstance("play", "Wiedergabe", 2);
                NotificationManager.class.getMethod("createNotificationChannel", c).invoke(nm, ch);
                b = Notification.Builder.class.getConstructor(Context.class, String.class).newInstance(this, "play");
            } else b = new Notification.Builder(this);
            PendingIntent open = PendingIntent.getActivity(this, 0, new Intent(this, MainActivity.class), PendingIntent.FLAG_UPDATE_CURRENT);
            b.setContentTitle(title).setContentText(artist).setSmallIcon(R.drawable.ic_mono)
             .setContentIntent(open).setOngoing(playing).setVisibility(Notification.VISIBILITY_PUBLIC);
            b.addAction(android.R.drawable.ic_media_previous, "Zurück", act("prev", 1));
            b.addAction(playing ? android.R.drawable.ic_media_pause : android.R.drawable.ic_media_play, playing ? "Pause" : "Play", act("toggle", 2));
            b.addAction(android.R.drawable.ic_media_next, "Weiter", act("next", 3));
            Notification.MediaStyle ms = new Notification.MediaStyle().setShowActionsInCompactView(0, 1, 2);
            if (MainActivity.session != null) try {
                ms.setMediaSession(MainActivity.session.getSessionToken());
            } catch (Exception e) { }
            b.setStyle(ms);
            startForeground(1, b.build());
        } catch (Exception e) { }
        return START_STICKY;
    }
}
