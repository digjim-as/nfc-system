package com.digjim.digitalid

import android.content.Intent
import android.nfc.NfcAdapter
import android.nfc.Tag
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.runtime.mutableStateOf
import com.digjim.digitalid.data.SupabaseClient
import com.digjim.digitalid.nfc.NfcManager
import com.digjim.digitalid.ui.DigJimApp

class MainActivity : ComponentActivity() {
  private val nfcManager by lazy { NfcManager(this) }
  private val supabaseClient by lazy {
    SupabaseClient(BuildConfig.SUPABASE_URL, BuildConfig.SUPABASE_ANON_KEY)
  }
  private var currentTag: Tag? = null
  private val tagState = mutableStateOf<NfcManager.TagData?>(null)

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    handleIntent(intent)
    setContent {
      DigJimApp(
        tag = tagState.value,
        client = supabaseClient,
        onWrite = { url -> writeTag(url) },
      )
    }
  }

  override fun onResume() {
    super.onResume()
    nfcManager.enableForegroundDispatch(this)
  }

  override fun onPause() {
    nfcManager.disableForegroundDispatch(this)
    super.onPause()
  }

  override fun onNewIntent(intent: Intent) {
    super.onNewIntent(intent)
    setIntent(intent)
    handleIntent(intent)
  }

  private fun handleIntent(intent: Intent) {
    if (intent.action != NfcAdapter.ACTION_NDEF_DISCOVERED && intent.action != NfcAdapter.ACTION_TECH_DISCOVERED) {
      return
    }
    val tag = intent.getParcelableExtra<Tag>(NfcAdapter.EXTRA_TAG) ?: return
    currentTag = tag
    runCatching { tagState.value = nfcManager.read(tag) }
  }

  private fun writeTag(url: String) {
    val tag = currentTag ?: throw IllegalStateException("Scan en brik først")
    nfcManager.write(tag, url)
    tagState.value = nfcManager.read(tag)
  }
}
