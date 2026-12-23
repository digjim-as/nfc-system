import { describe, expect, it } from 'vitest';
import { buildCustomerUrl } from './production';

describe('buildCustomerUrl', () => {
  it('builds a customer URL with the unit id', () => {
    expect(buildCustomerUrl('https://example.test/nfc-system/customer/', 'unit-1')).toBe(
      'https://example.test/nfc-system/customer/?id=unit-1',
    );
  });

  it('encodes the unit id', () => {
    expect(buildCustomerUrl('https://example.test/customer/', 'unit 1')).toBe(
      'https://example.test/customer/?id=unit%201',
    );
  });
});
