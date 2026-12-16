/**
 * Formats Turkish phone numbers as user types:
 * - 10 digits (e.g. 5555555555) -> "555 555 55 55"
 * - 11 digits starting with 0 (e.g. 05555555555) -> "0555 555 55 55"
 */
export function formatPhoneInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 11);
  if (!digits) return '';
  if (digits.startsWith('0')) {
    const p1 = digits.slice(0, 4);
    const p2 = digits.slice(4, 7);
    const p3 = digits.slice(7, 9);
    const p4 = digits.slice(9, 11);
    return [p1, p2, p3, p4].filter(Boolean).join(' ');
  }
  const d = digits.slice(0, 10);
  const p1 = d.slice(0, 3);
  const p2 = d.slice(3, 6);
  const p3 = d.slice(6, 8);
  const p4 = d.slice(8, 10);
  return [p1, p2, p3, p4].filter(Boolean).join(' ');
}

/**
 * Formats integer money inputs with dot thousand separators:
 * - "50000" -> "50.000"
 * - "1250000" -> "1.250.000"
 */
export function formatMoneyInput(raw: string | number): string {
  const digits = String(raw ?? '').replace(/\D/g, '');
  if (!digits) return '';
  return Number(digits).toLocaleString('tr-TR');
}

export function parseMoneyInput(formatted: string | number): number {
  const digits = String(formatted ?? '').replace(/\D/g, '');
  return digits ? Number(digits) : 0;
}
