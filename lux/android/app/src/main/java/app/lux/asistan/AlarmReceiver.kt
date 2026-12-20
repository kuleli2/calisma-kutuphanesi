package app.lux.asistan

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.media.AudioAttributes
import android.media.RingtoneManager
import androidx.core.app.NotificationCompat
import org.json.JSONObject

/** Alarm çaldığında bildirimi gösterir, sonrakini kurar; bildirimdeki Tamam / Ertele düğmelerini işler. */
class AlarmReceiver : BroadcastReceiver() {
    companion object {
        const val FIRE = "app.lux.FIRE"
        const val DONE = "app.lux.DONE"
        const val SNOOZE = "app.lux.SNOOZE"
        const val CHANNEL = "lux_alarm_v1"

        fun ensureChannel(ctx: Context) {
            val nm = ctx.getSystemService(NotificationManager::class.java)
            if (nm.getNotificationChannel(CHANNEL) != null) return
            val ch = NotificationChannel(CHANNEL, "Hatırlatmalar", NotificationManager.IMPORTANCE_HIGH).apply {
                description = "Lux'un tam saatinde çalan hatırlatmaları"
                enableVibration(true)
                vibrationPattern = longArrayOf(0, 300, 150, 300)
                setSound(
                    RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION),
                    AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM)
                        .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build()
                )
                lockscreenVisibility = NotificationCompat.VISIBILITY_PUBLIC
            }
            nm.createNotificationChannel(ch)
        }
    }

    override fun onReceive(ctx: Context, intent: Intent) {
        val id = intent.getStringExtra("id") ?: return
        val nm = ctx.getSystemService(NotificationManager::class.java)
        val now = System.currentTimeMillis()
        when (intent.action) {
            FIRE -> {
                val e = Schedule.get(ctx, id) ?: return
                val occ = intent.getLongExtra("occ", now)
                val off = intent.getIntExtra("off", 0)
                show(ctx, e, occ, off)
                Schedule.pushEvent(ctx, JSONObject().put("type", "fired").put("id", id).put("occ", occ).put("off", off).put("at", now))
                // sıradaki uyarı / tekrar
                val next = Schedule.arm(ctx, e, now + 1000)
                if (next == null && id.startsWith("snooze:")) Schedule.remove(ctx, id)
                LuxWidget.refresh(ctx)
            }
            DONE -> {
                nm.cancel(id.hashCode())
                val origin = Schedule.get(ctx, id)?.optString("origin")?.takeIf { it.isNotEmpty() } ?: id
                Schedule.pushEvent(ctx, JSONObject().put("type", "done").put("id", origin).put("occ", intent.getLongExtra("occ", now)).put("at", now))
            }
            SNOOZE -> {
                nm.cancel(id.hashCode())
                val src = Schedule.get(ctx, id) ?: return
                val origin = src.optString("origin").takeIf { it.isNotEmpty() } ?: id
                val until = now + 10 * 60_000L
                val sid = "snooze:$origin"
                val e = JSONObject()
                    .put("id", sid).put("origin", origin)
                    .put("title", src.optString("title")).put("body", src.optString("body"))
                    .put("kind", "snooze")
                    .put("rule", JSONObject().put("type", "once").put("at", until))
                Schedule.put(ctx, e)
                Schedule.pushEvent(ctx, JSONObject().put("type", "snooze").put("id", origin).put("until", until).put("at", now))
                LuxWidget.refresh(ctx)
            }
        }
    }

    private fun show(ctx: Context, e: JSONObject, occ: Long, off: Int) {
        ensureChannel(ctx)
        val id = e.getString("id")
        val origin = e.optString("origin").takeIf { it.isNotEmpty() } ?: id
        val kind = e.optString("kind")
        val title = e.optString("title").ifBlank { "Hatırlatma" }
        val text = when {
            kind == "timer" -> "Süre doldu"
            off > 0 -> "${Schedule.offsetText(off)} · ${Schedule.whenText(occ)}"
            e.optString("body").isNotBlank() -> e.optString("body")
            else -> Schedule.whenText(occ).replace("Bugün ", "Şimdi · ")
        }
        val open = Intent(ctx, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
            putExtra("alarmId", origin); putExtra("occ", occ); putExtra("off", off)
            putExtra("title", title); putExtra("text", text); putExtra("kind", kind)
        }
        val openPi = PendingIntent.getActivity(ctx, id.hashCode(), open, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        fun act(a: String): PendingIntent {
            val i = Intent(ctx, AlarmReceiver::class.java).apply { action = a; putExtra("id", id); putExtra("occ", occ) }
            return PendingIntent.getBroadcast(ctx, (a + id).hashCode(), i, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        }
        val n = NotificationCompat.Builder(ctx, CHANNEL)
            .setSmallIcon(R.drawable.ic_stat_lux)
            .setColor(0xFFE8C27A.toInt())
            .setContentTitle(title)
            .setContentText(text)
            .setCategory(NotificationCompat.CATEGORY_ALARM)
            .setPriority(NotificationCompat.PRIORITY_MAX)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setAutoCancel(true)
            .setContentIntent(openPi)
            .setFullScreenIntent(openPi, true)
            .addAction(0, "Tamam", act(DONE))
            .addAction(0, "10 dk ertele", act(SNOOZE))
            .build()
        ctx.getSystemService(NotificationManager::class.java).notify(id.hashCode(), n)
    }
}
