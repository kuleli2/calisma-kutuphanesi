package app.lux.asistan

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/** Telefon yeniden açıldığında, saat/saat dilimi değiştiğinde ya da uygulama güncellendiğinde alarmları yeniden kurar. */
class BootReceiver : BroadcastReceiver() {
    override fun onReceive(ctx: Context, intent: Intent) {
        Schedule.rearmAll(ctx)
    }
}
