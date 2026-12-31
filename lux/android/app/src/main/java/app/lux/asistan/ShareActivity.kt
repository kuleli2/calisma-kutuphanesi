package app.lux.asistan

import android.app.Activity
import android.content.Intent
import android.os.Bundle
import android.widget.Toast

/** Görünmez geçiş: paylaşılan ya da seçilen düz yazıyı Lux'un onay ekranına taşır. Dosya ve bağlantı içeriği okumaz. */
class ShareActivity : Activity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val text = when (intent?.action) {
            Intent.ACTION_SEND -> intent.getCharSequenceExtra(Intent.EXTRA_TEXT)
            Intent.ACTION_PROCESS_TEXT -> intent.getCharSequenceExtra(Intent.EXTRA_PROCESS_TEXT)
            else -> null
        }?.toString()?.let { MainActivity.limit(it) }?.trim()
        if (text.isNullOrEmpty()) {
            Toast.makeText(this, "Lux yalnız yazı alabilir", Toast.LENGTH_SHORT).show()
        } else {
            startActivity(
                Intent(this, MainActivity::class.java).setAction(MainActivity.ACTION_SHARED)
                    .putExtra(MainActivity.EXTRA_SHARED, text).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            )
        }
        finish()
    }
}
