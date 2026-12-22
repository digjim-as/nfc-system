package com.digjim.digitalid.ui

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Button
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Tab
import androidx.compose.material3.TabRow
import androidx.compose.material3.Text
import androidx.compose.material3.TextField
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.digjim.digitalid.BuildConfig
import com.digjim.digitalid.data.DataException
import com.digjim.digitalid.data.Product
import com.digjim.digitalid.data.SupabaseClient
import com.digjim.digitalid.data.UnitEvent
import com.digjim.digitalid.data.UnitLookup
import com.digjim.digitalid.nfc.NfcManager
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.util.UUID

@Composable
fun DigJimApp(
  tag: NfcManager.TagData?,
  client: SupabaseClient,
  onWrite: (String) -> Unit,
) {
  var signedIn by remember { mutableStateOf(client.isSignedIn) }
  if (signedIn) {
    CoreScreen(tag = tag, client = client, onWrite = onWrite, onSignOut = {
      client.signOut()
      signedIn = false
    })
  } else {
    LoginScreen(client = client, onSignedIn = { signedIn = true })
  }
}

@Composable
private fun LoginScreen(client: SupabaseClient, onSignedIn: () -> Unit) {
  var email by remember { mutableStateOf("") }
  var password by remember { mutableStateOf("") }
  var message by remember { mutableStateOf("") }
  var busy by remember { mutableStateOf(false) }
  val scope = rememberCoroutineScope()

  Column(modifier = Modifier.fillMaxSize().padding(16.dp)) {
    Text("DigJim Digital ID", style = MaterialTheme.typography.headlineMedium)
    TextField(value = email, onValueChange = { email = it }, label = { Text("E-mail") })
    TextField(value = password, onValueChange = { password = it }, label = { Text("Password") })
    Button(
      onClick = {
        busy = true
        scope.launch {
          try {
            withContext(Dispatchers.IO) { client.signIn(email, password) }
            onSignedIn()
          } catch (error: Exception) {
            message = (error as? DataException)?.userMessage ?: "Login mislykkedes. Kontrollér e-mail og password."
          } finally {
            busy = false
          }
        }
      },
      enabled = !busy && email.isNotBlank() && password.isNotBlank(),
    ) {
      Text(if (busy) "Logger ind …" else "Log ind")
    }
    if (message.isNotBlank()) Text(message)
  }
}

@Composable
private fun CoreScreen(
  tag: NfcManager.TagData?,
  client: SupabaseClient,
  onWrite: (String) -> Unit,
  onSignOut: () -> Unit,
) {
  var tab by remember { mutableStateOf(0) }
  Column(modifier = Modifier.fillMaxSize().padding(16.dp)) {
    Text("DigJim Digital ID", style = MaterialTheme.typography.headlineMedium)
    Button(onClick = onSignOut) { Text("Log ud") }
    TabRow(selectedTabIndex = tab) {
      Tab(selected = tab == 0, onClick = { tab = 0 }, text = { Text("Produktion") })
      Tab(selected = tab == 1, onClick = { tab = 1 }, text = { Text("Lager") })
      Tab(selected = tab == 2, onClick = { tab = 2 }, text = { Text("Opslag") })
    }
    when (tab) {
      0 -> ProductionScreen(tag = tag, client = client, onWrite = onWrite)
      1 -> WarehouseScreen(client = client)
      else -> LookupScreen(client = client)
    }
  }
}

@Composable
private fun ProductionScreen(
  tag: NfcManager.TagData?,
  client: SupabaseClient,
  onWrite: (String) -> Unit,
) {
  val products = remember { mutableStateListOf<Product>() }
  var selectedProduct by remember { mutableStateOf<Product?>(null) }
  var productMenu by remember { mutableStateOf(false) }
  var serialNumber by remember { mutableStateOf("") }
  var productionOrderId by remember { mutableStateOf("") }
  var message by remember { mutableStateOf("") }
  var busy by remember { mutableStateOf(false) }
  val scope = rememberCoroutineScope()

  LaunchedEffect(client) {
    try {
      products.addAll(withContext(Dispatchers.IO) { client.listProducts() })
    } catch (error: Exception) {
      message = (error as? DataException)?.userMessage ?: "Produkter kunne ikke indlæses."
    }
  }

  Column(modifier = Modifier.padding(16.dp)) {
    Text(if (tag == null) "Scan en brik med telefonen" else "Brik: ${tag.uid}")
    Button(onClick = { productMenu = true }) {
      Text(selectedProduct?.name ?: "Vælg produkt")
    }
    DropdownMenu(expanded = productMenu, onDismissRequest = { productMenu = false }) {
      products.forEach { product ->
        DropdownMenuItem(
          text = { Text(product.name) },
          onClick = {
            selectedProduct = product
            productMenu = false
          },
        )
      }
    }
    TextField(value = serialNumber, onValueChange = { serialNumber = it }, label = { Text("Serienummer") })
    TextField(value = productionOrderId, onValueChange = { productionOrderId = it }, label = { Text("Produktionsordre (valgfri)") })
    Button(
      onClick = {
        val currentTag = tag
        val product = selectedProduct
        if (currentTag == null || product == null) return@Button
        val existingUnitId = currentTag.url?.substringAfter("id=", "")?.substringBefore("&")
        val unitId = existingUnitId?.takeIf { it.isNotBlank() } ?: UUID.randomUUID().toString()
        val customerUrl = currentTag.url ?: "${BuildConfig.CUSTOMER_BASE_URL}?id=$unitId"
        busy = true
        scope.launch {
          try {
            if (currentTag.url == null) onWrite(customerUrl)
            withContext(Dispatchers.IO) {
              client.registerProduction(
                uid = currentTag.uid,
                unitId = unitId,
                customerUrl = customerUrl,
                productId = product.id,
                serialNumber = serialNumber.trim(),
                productionOrderId = productionOrderId.trim().takeIf { it.isNotBlank() },
              )
            }
            message = "Produktion registreret"
          } catch (error: Exception) {
            message = (error as? DataException)?.userMessage ?: "Produktionen kunne ikke registreres."
          } finally {
            busy = false
          }
        }
      },
      enabled = !busy && tag != null && selectedProduct != null && serialNumber.isNotBlank(),
    ) {
      Text(if (busy) "Registrerer …" else "Skriv og registrer")
    }
    if (message.isNotBlank()) Text(message)
  }
}

@Composable
private fun WarehouseScreen(client: SupabaseClient) {
  var unitId by remember { mutableStateOf("") }
  var location by remember { mutableStateOf("") }
  var message by remember { mutableStateOf("") }
  var busy by remember { mutableStateOf(false) }
  val scope = rememberCoroutineScope()

  Column(modifier = Modifier.padding(16.dp)) {
    TextField(value = unitId, onValueChange = { unitId = it }, label = { Text("Enheds-id") })
    TextField(value = location, onValueChange = { location = it }, label = { Text("Placering") })
    Button(
      onClick = {
        busy = true
        scope.launch {
          try {
            withContext(Dispatchers.IO) { client.registerStock(unitId.trim(), location.trim()) }
            message = "Lager registreret"
          } catch (error: Exception) {
            message = (error as? DataException)?.userMessage ?: "Lageret kunne ikke registreres."
          } finally {
            busy = false
          }
        }
      },
      enabled = !busy && unitId.isNotBlank() && location.isNotBlank(),
    ) {
      Text(if (busy) "Registrerer …" else "Registrer på lager")
    }
    if (message.isNotBlank()) Text(message)
  }
}

@Composable
private fun LookupScreen(client: SupabaseClient) {
  var uid by remember { mutableStateOf("") }
  var unit by remember { mutableStateOf<UnitLookup?>(null) }
  var events by remember { mutableStateOf<List<UnitEvent>>(emptyList()) }
  var message by remember { mutableStateOf("") }
  var busy by remember { mutableStateOf(false) }
  val scope = rememberCoroutineScope()

  Column(modifier = Modifier.padding(16.dp)) {
    TextField(value = uid, onValueChange = { uid = it }, label = { Text("Brikkens UID") })
    Button(
      onClick = {
        busy = true
        scope.launch {
          try {
            val result = withContext(Dispatchers.IO) { client.lookupUnit(uid.trim()) }
            if (result == null) {
              unit = null
              events = emptyList()
              message = "Brikken blev ikke fundet."
            } else {
              unit = result
              events = withContext(Dispatchers.IO) { client.listUnitEvents(result.unitId) }
              message = ""
            }
          } catch (error: Exception) {
            unit = null
            events = emptyList()
            message = (error as? DataException)?.userMessage ?: "Opslaget mislykkedes."
          } finally {
            busy = false
          }
        }
      },
      enabled = !busy && uid.isNotBlank(),
    ) {
      Text(if (busy) "Slår op …" else "Slå op")
    }
    if (message.isNotBlank()) Text(message)
    unit?.let { result ->
      Text(result.productName)
      Text("Serienummer: ${result.serialNumber}")
      Text("Status: ${result.unitStatus}")
      Text("Placering: ${result.location ?: "Ikke registreret"}")
      Text("Hændelser")
      events.forEach { event ->
        Text("${event.occurredAt} · ${event.type} · ${event.actorName}")
      }
    }
  }
}
