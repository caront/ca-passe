import type { Rect } from './crop';
import { hasIngredientList, looksLikeIngredients } from './label';

/** A barcode the camera saw, already checked by `normalizeScannedCode`. `bounds` is in points, like the aiming frame. */
export interface SeenCode { code: string; at: number; bounds: Rect | null }

/** What a photo shows: an ingredient list, a barcode, or nothing the app can use. */
export type PhotoContent = { kind: 'label' } | { kind: 'product'; code: string } | { kind: 'none' };

/** The only barcode of a photo. Null when there are two different ones: picking one could show another product's verdict. */
export function singleCode(codes: readonly string[]): string | null {
  const different = new Set(codes);
  return different.size === 1 ? codes[0] : null;
}

/** The barcode that was in the frame since `since` (see `singleCode`). */
export function codeInFrame(seen: readonly SeenCode[], frame: Rect, since: number): string | null {
  const inside = ({ bounds: b }: SeenCode) => {
    // Unknown position: kept, as when scanning live.
    if (!b || (b.width <= 0 && b.height <= 0) || frame.width <= 0) return true;
    const x = b.x + b.width / 2;
    const y = b.y + b.height / 2;
    return x >= frame.x && x <= frame.x + frame.width && y >= frame.y && y <= frame.y + frame.height;
  };
  return singleCode(seen.filter((s) => s.at >= since && inside(s)).map((s) => s.code));
}

/**
 * A list with its title wins over a barcode: the user aimed at it, and it is what the package really says.
 * Without the title, the text next to a barcode is often an address or a slogan with commas, so the barcode wins.
 */
export function photoContent(text: string, code: string | null): PhotoContent {
  if (looksLikeIngredients(text) && (!code || hasIngredientList(text))) return { kind: 'label' };
  return code ? { kind: 'product', code } : { kind: 'none' };
}
