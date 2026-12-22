export type UnitStatus =
  | 'produced'
  | 'in_stock'
  | 'picked'
  | 'shipped'
  | 'warranty_registered'
  | 'service'
  | 'discarded';

export type EventType =
  | 'produced'
  | 'tag_assigned'
  | 'tag_replaced'
  | 'tag_discarded'
  | 'stock_registered'
  | 'picked'
  | 'ready_to_ship'
  | 'shipped'
  | 'warranty_registered'
  | 'service'
  | 'copy_detected'
  | 'scanned';

export interface Product {
  id: string;
  sku: string;
  name: string;
  model: string;
  warrantyMonths: number;
}

export interface ProductionOrder {
  id: string;
  orderNumber: string;
  productId: string;
  quantity: number;
  status: string;
  producedCount: number;
}

export interface UnitLookup {
  unitId: string;
  serialNumber: string;
  productSku: string;
  productName: string;
  unitStatus: UnitStatus;
  productionDate: string;
  tagUid: string;
  writtenUrl: string | null;
  location: string | null;
  lastEventAt: string | null;
}

export interface UnitEvent {
  eventId: string;
  type: EventType;
  occurredAt: string;
  actorName: string;
  location: string | null;
  note: string | null;
}

export interface ProductionInput {
  uid: string;
  unitId: string;
  customerUrl: string;
  productId: string;
  serialNumber: string;
  productionOrderId?: string;
}
