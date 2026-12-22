import { getSupabaseClient } from './client';
import { asDataError } from './errors';
import type { ProductionInput, Product, ProductionOrder, UnitEvent, UnitLookup } from './types';

function snakeToCamel<T extends Record<string, unknown>>(row: T): T {
  return Object.fromEntries(
    Object.entries(row).map(([key, value]) => [
      key.replace(/_([a-z])/g, (_, letter: string) => letter.toUpperCase()),
      value,
    ]),
  ) as T;
}

export async function listProducts(): Promise<Product[]> {
  try {
    const { data, error } = await getSupabaseClient().rpc('list_products');
    if (error) throw error;
    return ((data ?? []) as Record<string, unknown>[]).map((row) => snakeToCamel(row) as unknown as Product);
  } catch (error) {
    throw asDataError(error);
  }
}

export async function listProductionOrders(): Promise<ProductionOrder[]> {
  try {
    const { data, error } = await getSupabaseClient().rpc('list_production_orders');
    if (error) throw error;
    return ((data ?? []) as Record<string, unknown>[]).map((row) => snakeToCamel(row) as unknown as ProductionOrder);
  } catch (error) {
    throw asDataError(error);
  }
}

export async function registerProduction(input: ProductionInput): Promise<string> {
  try {
    const { data, error } = await getSupabaseClient().rpc('register_production', {
      p_uid: input.uid,
      p_unit_id: input.unitId,
      p_customer_url: input.customerUrl,
      p_product_id: input.productId,
      p_serial_number: input.serialNumber,
      p_production_order_id: input.productionOrderId ?? null,
    });
    if (error) throw error;
    return data as string;
  } catch (error) {
    throw asDataError(error);
  }
}

export async function registerStock(unitId: string, location: string): Promise<string> {
  try {
    const { data, error } = await getSupabaseClient().rpc('register_stock', {
      p_unit_id: unitId,
      p_location: location,
    });
    if (error) throw error;
    return data as string;
  } catch (error) {
    throw asDataError(error);
  }
}

export async function lookupUnit(uid: string): Promise<UnitLookup> {
  try {
    const { data, error } = await getSupabaseClient().rpc('lookup_unit', { p_uid: uid });
    if (error) throw error;
    const row = (data as Record<string, unknown>[] | null)?.[0];
    if (!row) throw new Error('ukendt_brik');
    return snakeToCamel(row) as unknown as UnitLookup;
  } catch (error) {
    throw asDataError(error);
  }
}

export async function listUnitEvents(unitId: string): Promise<UnitEvent[]> {
  try {
    const { data, error } = await getSupabaseClient().rpc('list_unit_events', { p_unit_id: unitId });
    if (error) throw error;
    return ((data ?? []) as Record<string, unknown>[]).map((row) => snakeToCamel(row) as unknown as UnitEvent);
  } catch (error) {
    throw asDataError(error);
  }
}
