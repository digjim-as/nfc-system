import { describe, expect, it } from 'vitest';
import { formatDate, formatDateTime } from './format';

describe('formatDate', () => {
  it('formats a date in Norwegian format', () => {
    expect(formatDate('2026-12-23')).toBe('23.12.2026');
  });
});

describe('formatDateTime', () => {
  it('formats a timestamp in Europe/Oslo local time', () => {
    expect(formatDateTime('2026-12-23T09:20:48.20192+00:00')).toBe('23.12.2026 10:20');
  });

  it('handles Norwegian summer time', () => {
    expect(formatDateTime('2026-07-01T09:20:48+00:00')).toBe('01.07.2026 11:20');
  });

  it('handles missing and invalid values', () => {
    expect(formatDateTime(null)).toBe('');
    expect(formatDateTime('ugyldig')).toBe('ugyldig');
  });
});
