package com.digjim.digitalid.nfc

import android.app.Activity
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.nfc.NdefMessage
import android.nfc.NdefRecord
import android.nfc.NfcAdapter
import android.nfc.Tag
import android.nfc.tech.NdefFormatable
import android.nfc.tech.NfcA
import android.nfc.tech.Ndef as NdefTechnology
import java.io.IOException

class NfcManager(context: Context) {
  data class TagData(
    val uid: String,
    val url: String?,
  )

  private val adapter = NfcAdapter.getDefaultAdapter(context)
  private val context = context.applicationContext

  val isEnabled: Boolean
    get() = adapter?.isEnabled == true

  fun enableForegroundDispatch(activity: Activity) {
    val intent = PendingIntent.getActivity(
      context,
      0,
      Intent(context, activity::class.java).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP),
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )
    val ndefFilter = IntentFilter(NfcAdapter.ACTION_NDEF_DISCOVERED).apply {
      addDataType("text/plain")
    }
    val techFilter = IntentFilter(NfcAdapter.ACTION_TECH_DISCOVERED)
    val filters = arrayOf(ndefFilter, techFilter)
    val technologies = arrayOf(
      arrayOf(NdefTechnology::class.java.name, NdefFormatable::class.java.name, NfcA::class.java.name),
    )
    adapter?.enableForegroundDispatch(activity, intent, filters, technologies)
  }

  fun disableForegroundDispatch(activity: Activity) {
    adapter?.disableForegroundDispatch(activity)
  }

  fun read(tag: Tag): TagData {
    val uid = tag.id.joinToString("") { "%02X".format(it) }
    val ndef = NdefTechnology.get(tag)
    val message = if (ndef != null) {
      ndef.connect()
      try {
        ndef.ndefMessage
      } finally {
        runCatching { ndef.close() }
      }
    } else {
      null
    }
    return TagData(uid = uid, url = message?.url())
  }

  fun write(tag: Tag, url: String) {
    val message = NdefMessage(arrayOf(NdefRecord.createUrl(url)))
    val ndef = NdefTechnology.get(tag)
    if (ndef != null) {
      ndef.connect()
      try {
        if (!ndef.isWritable) throw IOException("Brikken er skrivebeskyttet")
        ndef.writeNdefMessage(message)
      } finally {
        runCatching { ndef.close() }
      }
      return
    }
    val formatable = NdefFormatable.get(tag) ?: throw IOException("Brikken understøtter ikke NDEF")
    formatable.connect()
    try {
      if (!formatable.isWritable) throw IOException("Brikken er skrivebeskyttet")
      formatable.format(message)
    } finally {
      runCatching { formatable.close() }
    }
  }

  private fun NdefMessage.url(): String? {
    val record = records.firstOrNull {
      it.tnf == NdefRecord.TNF_WELL_KNOWN && it.type.contentEquals(NdefRecord.RTD_URL)
    } ?: return null
    val payload = record.payload
    if (payload.isEmpty()) return null
    val prefix = when (payload[0].toInt()) {
      0x00 -> "http://www."
      0x01 -> "https://www."
      0x02 -> "http://"
      0x03 -> "https://"
      else -> ""
    }
    return prefix + String(payload.copyOfRange(1, payload.size), Charsets.UTF_8)
  }
}
