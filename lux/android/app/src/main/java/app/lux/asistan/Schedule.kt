package app.lux.asistan

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import org.json.JSONArray
import org.json.JSONObject
import java.time.Instant
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.YearMonth
import java.time.ZoneId

/**
 * Hatırlatmaların telefonda saklanması ve Android'in alarm saatine kurulması.
 * Tekrar kuralı hesabı www/js/rules.js ile aynıdır; birini değiştirirsen ötekini de değiştir.
 */
object Schedule {
    private const val PREFS = "lux"
    private const val MIN = 60_000L

    fun prefs(ctx: Context) = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

    // ---------- Kayıtlar ----------
    fun all(ctx: Context): JSONObject = JSONObject(prefs(ctx).getString("entries", "{}") ?: "{}")
    private fun saveAll(ctx: Context, o: JSONObject) = prefs(ctx).edit().putString("entries", o.toString()).apply()
    fun get(ctx: Context, id: String): JSONObject? = all(ctx).optJSONObject(id)

    fun put(ctx: Context, e: JSONObject): Long? {
        val o = all(ctx); o.put(e.getString("id"), e); saveAll(ctx, o)
        return arm(ctx, e, System.currentTimeMillis())
    }

    fun remove(ctx: Context, id: String) {
        val o = all(ctx); o.remove(id); saveAll(ctx, o)
        cancel(ctx, id)
    }

    /** Uygulamadaki listenin tamamını alır; olmayanları iptal eder, hepsini yeniden kurar. */
    fun sync(ctx: Context, arr: JSONArray): JSONObject {
        val old = all(ctx)
        val fresh = JSONObject()
        for (i in 0 until arr.length()) { val e = arr.getJSONObject(i); fresh.put(e.getString("id"), e) }
        // ertelemeler uygulamada görünmez; koru
        old.keys().forEach { k -> if (k.startsWith("snooze:") && !fresh.has(k)) fresh.put(k, old.getJSONObject(k)) }
        old.keys().forEach { k -> if (!fresh.has(k)) cancel(ctx, k) }
        saveAll(ctx, fresh)
        val out = JSONObject()
        val now = System.currentTimeMillis()
        fresh.keys().forEach { k -> arm(ctx, fresh.getJSONObject(k), now)?.let { out.put(k, it) } }
        LuxWidget.refresh(ctx)
        return out
    }

    fun rearmAll(ctx: Context) {
        val o = all(ctx); val now = System.currentTimeMillis()
        o.keys().forEach { k -> arm(ctx, o.getJSONObject(k), now) }
        LuxWidget.refresh(ctx)
    }

    // ---------- Olay kaydı (bildirimden "Tamam" / "Ertele") ----------
    fun pushEvent(ctx: Context, ev: JSONObject) {
        val arr = JSONArray(prefs(ctx).getString("events", "[]"))
        arr.put(ev)
        prefs(ctx).edit().putString("events", arr.toString()).apply()
    }
    fun drainEvents(ctx: Context): String {
        val s = prefs(ctx).getString("events", "[]") ?: "[]"
        prefs(ctx).edit().putString("events", "[]").apply()
        return s
    }

    // ---------- Alarm kurma ----------
    fun canExact(ctx: Context): Boolean {
        val am = ctx.getSystemService(AlarmManager::class.java)
        return Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms()
    }

    private fun opIntent(ctx: Context, id: String, occ: Long, off: Int): PendingIntent {
        val i = Intent(ctx, AlarmReceiver::class.java).apply {
            action = AlarmReceiver.FIRE
            putExtra("id", id); putExtra("occ", occ); putExtra("off", off)
        }
        return PendingIntent.getBroadcast(ctx, id.hashCode(), i, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
    }

    fun cancel(ctx: Context, id: String) {
        val i = Intent(ctx, AlarmReceiver::class.java).apply { action = AlarmReceiver.FIRE }
        val pi = PendingIntent.getBroadcast(ctx, id.hashCode(), i, PendingIntent.FLAG_NO_CREATE or PendingIntent.FLAG_IMMUTABLE)
        if (pi != null) { ctx.getSystemService(AlarmManager::class.java).cancel(pi); pi.cancel() }
    }

    /** Bir sonraki uyarıyı kurar; kurulan zamanı döndürür. */
    fun arm(ctx: Context, e: JSONObject, now: Long): Long? {
        val id = e.getString("id")
        if (e.optBoolean("paused")) { cancel(ctx, id); return null }
        val a = nextAlert(e.optJSONObject("rule"), e.optJSONArray("alerts"), now)
        if (a == null) { cancel(ctx, id); return null }
        val am = ctx.getSystemService(AlarmManager::class.java)
        val op = opIntent(ctx, id, a.occ, a.off)
        val show = PendingIntent.getActivity(ctx, 1, Intent(ctx, MainActivity::class.java), PendingIntent.FLAG_IMMUTABLE)
        if (canExact(ctx)) {
            am.setAlarmClock(AlarmManager.AlarmClockInfo(a.t, show), op)
        } else {
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, a.t, op)
        }
        return a.t
    }

    // ---------- Kural hesabı ----------
    data class Alert(val t: Long, val occ: Long, val off: Int)

    private val zone: ZoneId get() = ZoneId.systemDefault()
    private fun ms(dt: LocalDateTime) = dt.atZone(zone).toInstant().toEpochMilli()
    private fun ldt(ms: Long) = LocalDateTime.ofInstant(Instant.ofEpochMilli(ms), zone)

    fun nextOccurrence(r: JSONObject?, from: Long): Long? {
        if (r == null) return null
        val f = ldt(from)
        val h = r.optInt("h", 9); val m = r.optInt("m", 0)
        when (r.optString("type")) {
            "once" -> { val at = r.optLong("at"); return if (at > from) at else null }
            "daily", "weekly" -> {
                val daysArr = r.optJSONArray("days")
                val days = if (r.optString("type") == "daily" || daysArr == null || daysArr.length() == 0) (1..7).toSet()
                    else (0 until daysArr.length()).map { daysArr.getInt(it) }.toSet()
                for (i in 0..8) {
                    val d = f.toLocalDate().plusDays(i.toLong())
                    val t = ms(d.atTime(h, m))
                    if (t > from && d.dayOfWeek.value in days) return t
                }
                return null
            }
            "monthly" -> {
                val every = maxOf(1, r.optInt("every", 1))
                val anc = r.optString("anchor", "${f.year}-${f.monthValue}").split("-")
                val ay = anc[0].toInt(); val am = anc.getOrElse(1) { "1" }.toInt()
                val day = r.optInt("day", 1)
                for (k in 0..(12 * every + 13)) {
                    val ym = YearMonth.of(f.year, f.monthValue).plusMonths(k.toLong())
                    val since = (ym.year - ay) * 12 + (ym.monthValue - am)
                    if (((since % every) + every) % every != 0) continue
                    val d = if (day == -1) ym.lengthOfMonth() else minOf(day, ym.lengthOfMonth())
                    val t = ms(ym.atDay(d).atTime(h, m))
                    if (t > from) return t
                }
                return null
            }
            "yearly" -> {
                val every = maxOf(1, r.optInt("every", 1))
                val ay = r.optInt("anchor", f.year)
                val month = r.optInt("month", 1); val day = r.optInt("day", 1)
                for (k in 0..(every * 2 + 2)) {
                    val y = f.year + k
                    if ((((y - ay) % every) + every) % every != 0) continue
                    val ym = YearMonth.of(y, month)
                    val t = ms(LocalDate.of(y, month, minOf(day, ym.lengthOfMonth())).atTime(h, m))
                    if (t > from) return t
                }
                return null
            }
            "interval" -> {
                val step = maxOf(1, r.optInt("everyMin", 60)) * MIN
                val start = r.optLong("start")
                var t = if (start > from) start else start + ((from - start) / step + 1) * step
                val hasWin = r.has("fromH") && !r.isNull("fromH")
                repeat(2000) {
                    if (!hasWin) return t
                    val hh = ldt(t).hour
                    if (hh >= r.optInt("fromH") && hh < r.optInt("toH")) return t
                    t += step
                }
                return null
            }
        }
        return null
    }

    fun nextAlert(r: JSONObject?, alerts: JSONArray?, now: Long): Alert? {
        val offs = if (alerts == null || alerts.length() == 0) listOf(0) else (0 until alerts.length()).map { alerts.getInt(it) }
        var best: Alert? = null
        var o = nextOccurrence(r, now)
        var n = 0
        while (n < 2 && o != null) {
            for (off in offs) {
                val t = o - off * MIN
                if (t > now && (best == null || t < best.t)) best = Alert(t, o, off)
            }
            o = nextOccurrence(r, o); n++
        }
        return best
    }

    // ---------- Gösterim ----------
    private val AY = arrayOf("Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara")
    fun whenText(t: Long, now: Long = System.currentTimeMillis()): String {
        val d = ldt(t); val n = ldt(now)
        val diff = java.time.temporal.ChronoUnit.DAYS.between(n.toLocalDate(), d.toLocalDate())
        val hm = "%02d:%02d".format(d.hour, d.minute)
        return when (diff) {
            0L -> "Bugün $hm"
            1L -> "Yarın $hm"
            else -> "${d.dayOfMonth} ${AY[d.monthValue - 1]} $hm"
        }
    }
    fun offsetText(off: Int): String = when {
        off == 0 -> ""
        off % 10080 == 0 -> "${off / 10080} hafta sonra"
        off % 1440 == 0 -> if (off == 1440) "Yarın" else "${off / 1440} gün sonra"
        off % 60 == 0 -> "${off / 60} saat sonra"
        else -> "$off dakika sonra"
    }
}
