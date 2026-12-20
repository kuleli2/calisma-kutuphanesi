package app.lux.asistan

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.widget.RemoteViews

/** Ana ekran widget'ı: sıradaki iş ve tek tuşla sesli kayıt. */
class LuxWidget : AppWidgetProvider() {
    override fun onUpdate(ctx: Context, mgr: AppWidgetManager, ids: IntArray) = refresh(ctx)

    companion object {
        fun refresh(ctx: Context) {
            val mgr = AppWidgetManager.getInstance(ctx)
            val ids = mgr.getAppWidgetIds(ComponentName(ctx, LuxWidget::class.java))
            if (ids.isEmpty()) return
            val goth = Schedule.prefs(ctx).getString("theme", "altin") == "gotik"
            val now = System.currentTimeMillis()
            // sıradaki olay
            val all = Schedule.all(ctx)
            var bestT = Long.MAX_VALUE; var bestTitle = ""
            all.keys().forEach { k ->
                val e = all.getJSONObject(k)
                if (e.optBoolean("paused")) return@forEach
                val t = Schedule.nextOccurrence(e.optJSONObject("rule"), now) ?: return@forEach
                if (t < bestT) { bestT = t; bestTitle = e.optString("title") }
            }
            val v = RemoteViews(ctx.packageName, R.layout.widget_lux)
            v.setInt(R.id.root, "setBackgroundResource", if (goth) R.drawable.widget_bg_goth else R.drawable.widget_bg_gold)
            val accent = if (goth) 0xFF8FF5D8.toInt() else 0xFFE8C27A.toInt()
            v.setTextColor(R.id.when_text, accent)
            v.setInt(R.id.mic, "setColorFilter", accent)
            if (bestT == Long.MAX_VALUE) {
                v.setTextViewText(R.id.when_text, "LUX")
                v.setTextViewText(R.id.title_text, "Sırada bir şey yok")
            } else {
                v.setTextViewText(R.id.when_text, Schedule.whenText(bestT, now).uppercase(java.util.Locale.forLanguageTag("tr")))
                v.setTextViewText(R.id.title_text, bestTitle)
            }
            val open = PendingIntent.getActivity(ctx, 10, Intent(ctx, MainActivity::class.java), PendingIntent.FLAG_IMMUTABLE)
            val voice = PendingIntent.getActivity(
                ctx, 11,
                Intent(ctx, MainActivity::class.java).setAction(MainActivity.ACTION_VOICE).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
                PendingIntent.FLAG_IMMUTABLE
            )
            v.setOnClickPendingIntent(R.id.root, open)
            v.setOnClickPendingIntent(R.id.mic, voice)
            mgr.updateAppWidget(ids, v)
        }
    }
}
