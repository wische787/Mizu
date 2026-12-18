package app.mizu.player;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Empfängt die Tasten der Benachrichtigung und reicht sie an die Oberfläche weiter. */
public class Ctl extends BroadcastReceiver {
    @Override public void onReceive(Context c, Intent i) { MainActivity.ctl(i.getAction()); }
}
