package app.lux.asistan

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.app.NotificationManager
import android.content.ActivityNotFoundException
import android.content.ClipboardManager
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.PowerManager
import android.os.VibrationEffect
import android.os.Vibrator
import android.provider.Settings
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import android.view.WindowManager
import android.webkit.JavascriptInterface
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Toast
import androidx.webkit.WebViewAssetLoader
import org.json.JSONArray
import org.json.JSONObject
import java.io.File

class MainActivity : Activity() {
    companion object {
        const val ACTION_VOICE = "app.lux.VOICE"
        const val ACTION_SHARED = "app.lux.SHARED"
        const val EXTRA_SHARED = "shared"
        const val MAX_SHARED = 5000
        const val MAX_PACK = 2_000_000
        /** Cihazlar arası aktarım metni uzun olabilir; yalnız o kısaltılmaz. */
        fun limit(s: String) = s.take(if (s.contains("LUX-AKTARIM:")) MAX_PACK else MAX_SHARED)
        private const val REQ_AUDIO = 7
        private const val REQ_NOTIF = 8
        private const val REQ_FILE = 9
        private const val ORIGIN = "https://appassets.androidplatform.net"
    }

    private lateinit var web: WebView
    private var ready = false
    private val pendingJs = mutableListOf<String>()
    private var recognizer: SpeechRecognizer? = null
    private var listenAfterGrant = false
    private var fileCallback: ValueCallback<Array<Uri>>? = null

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.statusBarColor = Color.BLACK
        window.navigationBarColor = Color.BLACK
        AlarmReceiver.ensureChannel(this)

        val loader = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        web = WebView(this)
        web.setBackgroundColor(Color.parseColor("#07080D"))
        web.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            mediaPlaybackRequiresUserGesture = false
            allowFileAccess = false
            textZoom = 100
        }
        web.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(view: WebView, req: WebResourceRequest): WebResourceResponse? =
                loader.shouldInterceptRequest(req.url)

            override fun shouldOverrideUrlLoading(view: WebView, req: WebResourceRequest): Boolean {
                if (req.url.toString().startsWith(ORIGIN)) return false
                try { startActivity(Intent(Intent.ACTION_VIEW, req.url)) } catch (_: Exception) {}
                return true
            }

            override fun onPageFinished(view: WebView, url: String) {
                ready = true
                pendingJs.forEach { web.evaluateJavascript(it, null) }
                pendingJs.clear()
            }
        }
        web.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(v: WebView, cb: ValueCallback<Array<Uri>>, p: FileChooserParams): Boolean {
                fileCallback?.onReceiveValue(null)
                fileCallback = cb
                return try { startActivityForResult(p.createIntent(), REQ_FILE); true }
                catch (_: ActivityNotFoundException) { fileCallback = null; false }
            }
        }
        web.addJavascriptInterface(Bridge(), "LuxNative")
        setContentView(web)
        web.loadUrl("$ORIGIN/assets/index.html")

        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), REQ_NOTIF)
        }
        // Uygulama yeniden kurulurken (geçmişten açma, bellek boşalması) eski paylaşım tekrar açılmasın
        val replay = savedInstanceState != null || (intent.flags and Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0
        if (!(replay && intent.action == ACTION_SHARED)) handleIntent(intent)
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        handleIntent(intent)
    }

    override fun onResume() {
        super.onResume()
        js("window.Lux && Lux.onResume && Lux.onResume()")
    }

    private fun handleIntent(i: Intent?) {
        if (i == null) return
        val alarmId = i.getStringExtra("alarmId")
        if (alarmId != null) {
            if (Build.VERSION.SDK_INT >= 27) { setShowWhenLocked(true); setTurnScreenOn(true) }
            else @Suppress("DEPRECATION") window.addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON)
            val o = JSONObject()
                .put("id", alarmId).put("occ", i.getLongExtra("occ", 0)).put("off", i.getIntExtra("off", 0))
                .put("title", i.getStringExtra("title")).put("text", i.getStringExtra("text")).put("kind", i.getStringExtra("kind"))
            js("window.Lux && Lux.onAlarm($o)")
            i.removeExtra("alarmId")
        } else if (i.action == ACTION_VOICE) {
            js("window.Lux && Lux.onWidgetVoice()")
            i.action = null
        } else if (i.action == ACTION_SHARED) {
            if (Build.VERSION.SDK_INT >= 27) setShowWhenLocked(false) // mesaj metni kilit ekranında görünmesin
            val text = i.getStringExtra(EXTRA_SHARED)?.let { limit(it) }.orEmpty()
            js("window.Lux && Lux.onShared(${JSONObject.quote(text)})")
            i.removeExtra(EXTRA_SHARED)
            i.action = null
        }
    }

    private fun js(code: String) {
        runOnUiThread { if (ready) web.evaluateJavascript(code, null) else pendingJs.add(code) }
    }

    @Deprecated("Deprecated in Java")
    override fun onBackPressed() {
        web.evaluateJavascript("(window.Lux && Lux.back) ? Lux.back() : false") { r ->
            if (r != "true") @Suppress("DEPRECATION") super.onBackPressed()
        }
    }

    // ---------- Ses tanıma (telefonun kendi tanıyıcısı) ----------
    private fun voiceEvent(type: String, text: String = "") {
        js("window.Lux && Lux.onVoice(${JSONObject.quote(type)}, ${JSONObject.quote(text)})")
    }

    private fun startListening() {
        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            listenAfterGrant = true
            requestPermissions(arrayOf(Manifest.permission.RECORD_AUDIO), REQ_AUDIO)
            return
        }
        if (!SpeechRecognizer.isRecognitionAvailable(this)) { voiceEvent("error", "unavailable"); return }
        recognizer?.destroy()
        recognizer = SpeechRecognizer.createSpeechRecognizer(this).apply {
            setRecognitionListener(object : RecognitionListener {
                override fun onReadyForSpeech(p: Bundle?) = voiceEvent("start")
                override fun onBeginningOfSpeech() {}
                override fun onRmsChanged(rms: Float) { voiceEvent("level", rms.toString()) }
                override fun onBufferReceived(b: ByteArray?) {}
                override fun onEndOfSpeech() = voiceEvent("end")
                override fun onError(err: Int) = voiceEvent("error", err.toString())
                override fun onResults(r: Bundle?) {
                    voiceEvent("final", r?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)?.firstOrNull() ?: "")
                }
                override fun onPartialResults(r: Bundle?) {
                    voiceEvent("partial", r?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)?.firstOrNull() ?: "")
                }
                override fun onEvent(t: Int, p: Bundle?) {}
            })
        }
        val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
            putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
            putExtra(RecognizerIntent.EXTRA_LANGUAGE, "tr-TR")
            putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true)
            putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1)
            putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS, 1500L)
        }
        recognizer?.startListening(intent)
    }

    override fun onRequestPermissionsResult(code: Int, perms: Array<out String>, res: IntArray) {
        super.onRequestPermissionsResult(code, perms, res)
        if (code == REQ_AUDIO) {
            if (res.firstOrNull() == PackageManager.PERMISSION_GRANTED && listenAfterGrant) startListening()
            else voiceEvent("error", "permission")
            listenAfterGrant = false
        }
    }

    @Deprecated("Deprecated in Java")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        @Suppress("DEPRECATION") super.onActivityResult(requestCode, resultCode, data)
        if (requestCode == REQ_FILE) {
            fileCallback?.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(resultCode, data))
            fileCallback = null
        }
    }

    override fun onDestroy() {
        recognizer?.destroy()
        super.onDestroy()
    }

    // ---------- Web arayüzünün çağırdığı köprü ----------
    inner class Bridge {
        private val ctx get() = this@MainActivity

        @JavascriptInterface fun isNative() = true
        @JavascriptInterface fun sync(json: String): String = Schedule.sync(ctx, JSONArray(json)).toString()
        @JavascriptInterface fun upsert(json: String): String = (Schedule.put(ctx, JSONObject(json))?.toString() ?: "").also { LuxWidget.refresh(ctx) }
        @JavascriptInterface fun remove(id: String) { Schedule.remove(ctx, id); LuxWidget.refresh(ctx) }
        @JavascriptInterface fun events(): String = Schedule.drainEvents(ctx)
        @JavascriptInterface fun dismiss(id: String) { getSystemService(NotificationManager::class.java).cancel(id.hashCode()) }

        @JavascriptInterface fun startVoice() = runOnUiThread { startListening() }
        @JavascriptInterface fun stopVoice() = runOnUiThread { recognizer?.stopListening() }
        @JavascriptInterface fun cancelVoice() = runOnUiThread { recognizer?.cancel() }

        @JavascriptInterface fun status(): String {
            val pm = getSystemService(PowerManager::class.java)
            val nm = getSystemService(NotificationManager::class.java)
            return JSONObject()
                .put("exact", Schedule.canExact(ctx))
                .put("notif", nm.areNotificationsEnabled())
                .put("battery", pm.isIgnoringBatteryOptimizations(packageName))
                .put("fullscreen", Build.VERSION.SDK_INT < 34 || nm.canUseFullScreenIntent())
                .put("voice", SpeechRecognizer.isRecognitionAvailable(ctx))
                .put("brand", Build.MANUFACTURER)
                .put("sdk", Build.VERSION.SDK_INT)
                .toString()
        }
        @JavascriptInterface fun openSetting(which: String) = runOnUiThread {
            val pkg = Uri.parse("package:$packageName")
            val i = when (which) {
                "exact" -> if (Build.VERSION.SDK_INT >= 31) Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, pkg) else null
                "battery" -> @SuppressLint("BatteryLife") Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, pkg)
                "fullscreen" -> if (Build.VERSION.SDK_INT >= 34) Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT, pkg) else null
                "voice" -> Intent("com.android.settings.TTS_SETTINGS")
                else -> Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, packageName)
            } ?: Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, pkg)
            try { startActivity(i) } catch (_: Exception) { startActivity(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, pkg)) }
        }

        @JavascriptInterface fun setTheme(name: String) {
            Schedule.prefs(ctx).edit().putString("theme", name).apply()
            LuxWidget.refresh(ctx)
        }

        @JavascriptInterface fun vibrate(ms: Long) {
            val v = getSystemService(Vibrator::class.java) ?: return
            v.vibrate(VibrationEffect.createOneShot(ms, VibrationEffect.DEFAULT_AMPLITUDE))
        }

        // Yedek: uygulama verisi files/ içinde de tutulur (Android'in Google hesabı yedeğine dahil).
        @JavascriptInterface fun saveBackup(json: String) { File(filesDir, "lux-yedek.json").writeText(json) }
        @JavascriptInterface fun loadBackup(): String = File(filesDir, "lux-yedek.json").let { if (it.exists()) it.readText() else "" }

        @JavascriptInterface fun share(text: String, title: String) = runOnUiThread {
            val f = File(cacheDir, "lux-yedek.json").apply { writeText(text) }
            val uri = androidx.core.content.FileProvider.getUriForFile(ctx, "$packageName.files", f)
            val i = Intent(Intent.ACTION_SEND).setType("application/json")
                .putExtra(Intent.EXTRA_STREAM, uri).putExtra(Intent.EXTRA_SUBJECT, title)
                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            startActivity(Intent.createChooser(i, title))
        }

        // Panoyu yalnız "Kopyaladığımı ekle" düğmesine basılınca okur; şifre olarak işaretlenmiş içeriği almaz.
        @JavascriptInterface fun clip(): String {
            val clip = getSystemService(ClipboardManager::class.java)?.primaryClip
            val o = JSONObject()
            if (clip == null || clip.itemCount == 0) return o.put("text", "").toString()
            if (clip.description?.extras?.getBoolean("android.content.extra.IS_SENSITIVE") == true) return o.put("secret", true).toString()
            return o.put("text", clip.getItemAt(0).text?.toString()?.let { limit(it) }.orEmpty()).toString()
        }
        // Aktarım metnini WhatsApp vb. ile gönderme ve panoya kopyalama
        @JavascriptInterface fun shareText(text: String, title: String) = runOnUiThread {
            val i = Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text).putExtra(Intent.EXTRA_SUBJECT, title)
            startActivity(Intent.createChooser(i, title))
        }
        @JavascriptInterface fun copy(text: String, label: String) = runOnUiThread {
            getSystemService(ClipboardManager::class.java)?.setPrimaryClip(android.content.ClipData.newPlainText(label, text))
            Unit
        }
        @JavascriptInterface fun leave(msg: String) = runOnUiThread {
            if (msg.isNotEmpty()) Toast.makeText(ctx, msg, Toast.LENGTH_LONG).show()
            moveTaskToBack(true)
            Unit
        }

        @JavascriptInterface fun version(): String = packageManager.getPackageInfo(packageName, 0).versionName ?: ""
    }
}
