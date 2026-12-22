package com.digjim.digitalid.data

import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONArray
import org.json.JSONObject
import org.json.JSONTokener

class DataException(detail: String) : Exception(detail) {
  private val detail = detail

  val userMessage: String
    get() = when {
      detail.contains("utilstrekkelig_rolle") -> "Du har ikke rollen, der kræves til handlingen."
      detail.contains("mangler_brik_uid") -> "Brikkens UID mangler."
      detail.contains("ugyldig_kundeside_url") -> "Kundeside-URL’en er ugyldig."
      detail.contains("mangler_serienummer") -> "Serienummeret mangler."
      detail.contains("ukjent_produkt") -> "Produktet blev ikke fundet."
      detail.contains("serienummer_finnes") -> "Serienummeret findes allerede."
      detail.contains("mulig_kopi") -> "Scanningen kan være en kopi. Kontakt Dig Jim."
      detail.contains("produktionsordre_fuld") -> "Produktionsordren har nået sit antal."
      detail.contains("brikken_er_kasseret") -> "Brikken er kasseret."
      detail.contains("brikken_er_tilknyttet") -> "Brikken er allerede tilknyttet en enhed."
      detail.contains("mangler_placering") -> "Lagerplaceringen mangler."
      detail.contains("enheden_kan_ikke_registreres_pa_lager") -> "Enheden kan ikke registreres på lager i dens nuværende status."
      detail.contains("ukendt_enhed") || detail.contains("ukendt_brik") -> "Brikken eller enheden blev ikke fundet."
      detail.contains("AUTH_REQUIRED") -> "Log ind igen."
      else -> "Der opstod en fejl. Prøv igen."
    }
}

class SupabaseClient(
  private val baseUrl: String,
  private val anonKey: String,
) {
  private val http = OkHttpClient()
  private val json = "application/json; charset=utf-8".toMediaType()

  var accessToken: String? = null
    private set

  val isSignedIn: Boolean
    get() = accessToken != null

  fun signIn(email: String, password: String) {
    val body = JSONObject()
      .put("email", email)
      .put("password", password)
      .toString()
      .toRequestBody(json)
    val request = Request.Builder()
      .url("$baseUrl/auth/v1/token?grant_type=password")
      .header("apikey", anonKey)
      .post(body)
      .build()
    val result = JSONObject(execute(request))
    accessToken = result.getString("access_token")
  }

  fun signOut() {
    accessToken = null
  }

  fun listProducts(): List<Product> {
    val rows = rpc("list_products") as JSONArray
    return (0 until rows.length()).map { index ->
      val row = rows.getJSONObject(index)
      Product(
        id = row.getString("id"),
        sku = row.getString("sku"),
        name = row.getString("name"),
        model = row.getString("model"),
        warrantyMonths = row.getInt("warranty_months"),
      )
    }
  }

  fun registerProduction(
    uid: String,
    unitId: String,
    customerUrl: String,
    productId: String,
    serialNumber: String,
    productionOrderId: String?,
  ): String {
    val params = JSONObject()
      .put("p_uid", uid)
      .put("p_unit_id", unitId)
      .put("p_customer_url", customerUrl)
      .put("p_product_id", productId)
      .put("p_serial_number", serialNumber)
      .put("p_production_order_id", productionOrderId ?: JSONObject.NULL)
    return rpc("register_production", params) as String
  }

  fun registerStock(unitId: String, location: String): String {
    val params = JSONObject()
      .put("p_unit_id", unitId)
      .put("p_location", location)
    return rpc("register_stock", params) as String
  }

  fun lookupUnit(uid: String): UnitLookup? {
    val rows = rpc("lookup_unit", JSONObject().put("p_uid", uid)) as JSONArray
    if (rows.length() == 0) return null
    val row = rows.getJSONObject(0)
    return UnitLookup(
      unitId = row.getString("unit_id"),
      serialNumber = row.getString("serial_number"),
      productSku = row.getString("product_sku"),
      productName = row.getString("product_name"),
      unitStatus = row.getString("unit_status"),
      productionDate = row.getString("production_date"),
      tagUid = row.getString("tag_uid"),
      writtenUrl = if (row.isNull("written_url")) null else row.getString("written_url"),
      location = if (row.isNull("location")) null else row.getString("location"),
      lastEventAt = if (row.isNull("last_event_at")) null else row.getString("last_event_at"),
    )
  }

  fun listUnitEvents(unitId: String): List<UnitEvent> {
    val rows = rpc("list_unit_events", JSONObject().put("p_unit_id", unitId)) as JSONArray
    return (0 until rows.length()).map { index ->
      val row = rows.getJSONObject(index)
      UnitEvent(
        eventId = row.getString("event_id"),
        type = row.getString("type"),
        occurredAt = row.getString("occurred_at"),
        actorName = row.getString("actor_name"),
        location = if (row.isNull("location")) null else row.getString("location"),
        note = if (row.isNull("note")) null else row.getString("note"),
      )
    }
  }

  private fun rpc(function: String, params: JSONObject = JSONObject()): Any {
    val token = accessToken ?: throw DataException("AUTH_REQUIRED")
    val request = Request.Builder()
      .url("$baseUrl/rest/v1/rpc/$function")
      .header("apikey", anonKey)
      .header("Authorization", "Bearer $token")
      .post(params.toString().toRequestBody(json))
      .build()
    return JSONTokener(execute(request)).nextValue()
  }

  private fun execute(request: Request): String {
    val response = http.newCall(request).execute()
    return response.use {
      val body = it.body?.string().orEmpty()
      if (!it.isSuccessful) {
        throw DataException(body.ifBlank { "HTTP ${it.code}" })
      }
      body
    }
  }
}
