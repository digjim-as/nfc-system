import { describe, expect, it } from 'vitest';
import { asDataError, DataError } from './errors';

describe('asDataError', () => {
  it('maps database errors to Norwegian user messages', () => {
    const error = asDataError({ message: 'ERROR: mulig_kopi' });
    expect(error).toBeInstanceOf(DataError);
    expect(error.code).toBe('mulig_kopi');
    expect(error.message).toBe('Scanningen kan være en kopi. Kontakt Dig Jim.');
  });

  it('does not expose raw errors', () => {
    const error = asDataError(new Error('secret database detail'));
    expect(error.message).toBe('Der opstod en fejl. Prøv igen.');
    expect(error.message).not.toContain('secret');
  });

  it('preserves existing data errors', () => {
    const original = new DataError('TEST', 'Testbesked');
    expect(asDataError(original)).toBe(original);
  });
});
