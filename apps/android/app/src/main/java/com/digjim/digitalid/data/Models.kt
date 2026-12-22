package com.digjim.digitalid.data

data class Product(
  val id: String,
  val sku: String,
  val name: String,
  val model: String,
  val warrantyMonths: Int,
)

data class UnitLookup(
  val unitId: String,
  val serialNumber: String,
  val productSku: String,
  val productName: String,
  val unitStatus: String,
  val productionDate: String,
  val tagUid: String,
  val writtenUrl: String?,
  val location: String?,
  val lastEventAt: String?,
)

data class UnitEvent(
  val eventId: String,
  val type: String,
  val occurredAt: String,
  val actorName: String,
  val location: String?,
  val note: String?,
)
