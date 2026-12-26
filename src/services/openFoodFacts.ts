import { Platform } from 'react-native';
import { canon } from '../domain/text';
import type { Product } from '../domain/verdict';
import { i18n, t, type Locale } from '../i18n';

/** An error whose message can be shown to the user as is. */
export class OffError extends Error {}

/**
 * Open Food Facts (ODbL license).
 * - Search does NOT return allergens: it is for picking a product, never for a verdict.
 *   The verdict always comes from the full product page (`fetchProduct`).
 * - Limits: 10 searches/min and 15 product fetches/min per IP. No search on every keystroke.
 */
// Open Food Facts asks for a reachable contact in the User-Agent.
// Set in .env: EXPO_PUBLIC_OFF_CONTACT=… (inlined into the app at build time).
const CONTACT = process.env.EXPO_PUBLIC_OFF_CONTACT?.trim();
const USER_AGENT = CONTACT ? `CaPasse/0.1 (${CONTACT})` : 'CaPasse/0.1';
const TIMEOUT_MS = 15_000;

export interface ProductHit { code: string; name: string; brand: string; imageUrl?: string }

type Json = Record<string, unknown>;
const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
/** App language first, then the other one: names, photos and ingredients shown to the user. */
const langOrder = (): [Locale, Locale] => (i18n.locale === 'en' ? ['en', 'fr'] : ['fr', 'en']);
/** Localized name (`product_name_en`…), else the name in the product's main language. */
const localName = (p: Json) => langOrder().map((l) => str(p[`product_name_${l}`])).find(Boolean) || str(p.product_name);

const list = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);

async function getJson(url: string, signal?: AbortSignal): Promise<Json> {
  const controller = new AbortController();
  const abort = () => controller.abort();
  const timer = setTimeout(abort, TIMEOUT_MS);
  signal?.addEventListener('abort', abort);
  if (signal?.aborted) abort();
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      // Browsers manage the User-Agent themselves.
      headers: Platform.OS === 'web' ? undefined : { 'User-Agent': USER_AGENT },
    });
    if (res.status === 404) return { status: 0 };
    if (!res.ok) throw new OffError(res.status === 429 || res.status === 503 ? t('errors.tooMany') : t('errors.status', { status: res.status }));
    return (await res.json()) as Json;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', abort);
  }
}

export const isBarcode = (s: string) => /^\d{8,14}$/.test(s.replace(/\s/g, ''));

export async function searchProducts(query: string, signal?: AbortSignal): Promise<ProductHit[]> {
  const q = canon(query); // also strips Lucene syntax special characters
  if (!q) return [];
  const fields = 'code,product_name,product_name_fr,product_name_en,brands,image_front_small_url';
  const data = await getJson(`https://search.openfoodfacts.org/search?q=${encodeURIComponent(q)}&langs=${langOrder().join(',')}&page_size=20&fields=${fields}`, signal);
  if (!Array.isArray(data.hits)) throw new OffError(t('errors.unexpected'));
  return (data.hits as Json[])
    .map((h) => ({
      code: str(h.code),
      name: localName(h),
      brand: list(h.brands).map((b) => b.replace(/^[a-z]{2}:/, '')).join(', '),
      imageUrl: str(h.image_front_small_url) || undefined,
    }))
    .filter((h) => h.code && h.name);
}

/** Front photo at 400 px: app language first, then the main language, then the other one, then the thumbnail. */
function frontImage(p: Json): string | undefined {
  const selected = (p.selected_images as Json | undefined)?.front as Json | undefined;
  const display = (selected?.display ?? {}) as Json;
  const [first, second] = langOrder();
  return str(display[first]) || str(p.image_front_url) || str(display[second]) || str(p.image_url) || str(p.image_front_small_url) || undefined;
}

export function parseProduct(code: string, p: Json): Product {
  const fr = str(p.ingredients_text_fr);
  const en = str(p.ingredients_text_en);
  const original = str(p.ingredients_text);
  const lang = str(p.lang);
  return {
    code,
    name: localName(p) || t('product.unnamed'),
    brand: str(p.brands),
    imageUrl: frontImage(p),
    allergensTags: list(p.allergens_tags),
    tracesTags: list(p.traces_tags),
    ingredientsFr: fr || (lang === 'fr' ? original : ''),
    ingredientsEn: en || (lang === 'en' ? original : ''),
    ingredientsOther: lang !== 'fr' && lang !== 'en' ? original : '',
    soldInCanada: list(p.countries_tags).includes('en:canada'),
  };
}

/** Ingredient list to show: app language first. The verdict always reads both. */
export function shownIngredients(p: Product): string {
  const byLang = { fr: p.ingredientsFr, en: p.ingredientsEn };
  return langOrder().map((l) => byLang[l]).find(Boolean) || p.ingredientsOther;
}

/** `null` if the barcode is unknown. */
export async function fetchProduct(code: string, signal?: AbortSignal): Promise<Product | null> {
  const fields = 'code,lang,product_name,product_name_fr,product_name_en,brands,allergens_tags,traces_tags,ingredients_text,ingredients_text_fr,ingredients_text_en,image_front_small_url,image_front_url,image_url,selected_images,countries_tags';
  const data = await getJson(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=${fields}`, signal);
  if (data.status === 0 || typeof data.product !== 'object' || data.product === null) return null;
  return parseProduct(code, data.product as Json);
}
