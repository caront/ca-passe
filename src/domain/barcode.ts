/**
 * Codes-barres de produits (EAN-8, EAN-13, UPC-A, UPC-E).
 * Une lecture ratée qui tombe sur un autre produit donnerait le verdict d'un autre produit :
 * on refuse tout code dont la clé de contrôle est fausse.
 */

/** Clé de contrôle GTIN (EAN-8, UPC-A, EAN-13, GTIN-14). */
export function hasValidCheckDigit(code: string): boolean {
  if (!/^\d{8}$|^\d{12,14}$/.test(code)) return false;
  const digits = [...code].map(Number);
  const check = digits.pop()!;
  const sum = digits.reverse().reduce((acc, d, i) => acc + d * (i % 2 === 0 ? 3 : 1), 0);
  return (10 - (sum % 10)) % 10 === check;
}

/** UPC-E (8 chiffres) → UPC-A (12 chiffres), forme sous laquelle Open Food Facts range ces produits. */
export function expandUpcE(code: string): string | null {
  if (!/^[01]\d{7}$/.test(code)) return null;
  const [n, d1, d2, d3, d4, d5, d6, c] = [...code];
  let body: string;
  if (d6 <= '2') body = `${d1}${d2}${d6}0000${d3}${d4}${d5}`;
  else if (d6 === '3') body = `${d1}${d2}${d3}00000${d4}${d5}`;
  else if (d6 === '4') body = `${d1}${d2}${d3}${d4}00000${d5}`;
  else body = `${d1}${d2}${d3}${d4}${d5}0000${d6}`;
  return `${n}${body}${c}`;
}

/**
 * Code lu par la caméra → code à chercher, ou `null` s'il n'est pas sûr.
 * `type` est celui que renvoie expo-camera (`ean13`, `upc_e`…).
 */
export function normalizeScannedCode(type: string, data: string): string | null {
  const raw = data.replace(/\s/g, '');
  if (!/^\d+$/.test(raw)) return null;
  const code = type === 'upc_e' && raw.length === 8 ? expandUpcE(raw) : raw;
  return code && hasValidCheckDigit(code) ? code : null;
}
