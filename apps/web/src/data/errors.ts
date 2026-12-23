const messages: Record<string, string> = {
  utilstrekkelig_rolle: 'Du har ikke rollen, der kræves til handlingen.',
  mangler_brik_uid: 'Brikkens UID mangler.',
  ugyldig_kundeside_url: 'Kundeside-URL’en er ugyldig.',
  mangler_serienummer: 'Serienummeret mangler.',
  ukjent_produkt: 'Produktet blev ikke fundet.',
  serienummer_finnes: 'Serienummeret findes allerede.',
  mulig_kopi: 'Scanningen kan være en kopi. Kontakt Dig Jim.',
  ugyldig_produktionsordre: 'Produktionsordren er ugyldig.',
  produktionsordre_fuld: 'Produktionsordren har nået sit antal.',
  enhed_id_finnes: 'Enhedens id findes allerede.',
  brikken_er_kasseret: 'Brikken er kasseret.',
  brikken_er_tilknyttet: 'Brikken er allerede tilknyttet en enhed.',
  mangler_placering: 'Lagerplaceringen mangler.',
  enheden_kan_ikke_registreres_pa_lager: 'Enheden kan ikke registreres på lager i dens nuværende status.',
  ukendt_enhed: 'Enheden blev ikke fundet.',
  ukendt_brik: 'Brikken blev ikke fundet.',
};

export class DataError extends Error {
  constructor(
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'DataError';
  }
}

export function asDataError(error: unknown): DataError {
  if (error instanceof DataError) {
    return error;
  }
  const raw = typeof error === 'object' && error !== null && 'message' in error
    ? String(error.message)
    : String(error);
  const code = Object.keys(messages).find((key) => raw.includes(key)) ?? 'UNKNOWN';
  return new DataError(code, messages[code] ?? 'Der opstod en fejl. Prøv igen.');
}

export function errorMessage(error: unknown): string {
  return error instanceof DataError ? error.message : 'Der opstod en fejl. Prøv igen.';
}
