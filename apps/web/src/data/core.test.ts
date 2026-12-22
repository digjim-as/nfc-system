import { beforeEach, describe, expect, it, vi } from 'vitest';

const { rpc } = vi.hoisted(() => ({ rpc: vi.fn() }));

vi.mock('./client', () => ({
  getSupabaseClient: () => ({ rpc }),
}));

import { listProducts, lookupUnit, registerProduction } from './core';

describe('core data layer', () => {
  beforeEach(() => rpc.mockReset());

  it('maps product rows to camel case', async () => {
    rpc.mockResolvedValue({
      data: [{ id: 'p1', sku: 'SKU-1', name: 'Tand', model: 'Standard', warranty_months: 24 }],
      error: null,
    });
    await expect(listProducts()).resolves.toEqual([
      { id: 'p1', sku: 'SKU-1', name: 'Tand', model: 'Standard', warrantyMonths: 24 },
    ]);
  });

  it('maps lookup rows and rejects empty results', async () => {
    rpc.mockResolvedValue({ data: [], error: null });
    await expect(lookupUnit('UID-1')).rejects.toMatchObject({ code: 'ukendt_brik' });
  });

  it('passes production parameters to the database function', async () => {
    rpc.mockResolvedValue({ data: 'unit-1', error: null });
    const input = {
      uid: 'UID-1',
      unitId: 'unit-1',
      customerUrl: 'https://example.test/customer/?id=unit-1',
      productId: 'product-1',
      serialNumber: 'SN-1',
    };
    await expect(registerProduction(input)).resolves.toBe('unit-1');
    expect(rpc).toHaveBeenCalledWith('register_production', {
      p_uid: 'UID-1',
      p_unit_id: 'unit-1',
      p_customer_url: input.customerUrl,
      p_product_id: 'product-1',
      p_serial_number: 'SN-1',
      p_production_order_id: null,
    });
  });
});
