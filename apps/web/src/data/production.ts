export function buildCustomerUrl(baseUrl: string, unitId: string): string {
  return `${baseUrl}?id=${encodeURIComponent(unitId)}`;
}
