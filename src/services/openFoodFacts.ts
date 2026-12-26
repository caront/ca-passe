import { Platform } from 'react-native';
import { canon } from '../domain/text';
import type { Product } from '../domain/verdict';

/**
 * Open Food Facts (licence ODbL).
 * - La recherche ne renvoie PAS les allergènes : elle sert à choisir un produit, jamais à donner un verdict.
 *   Le verdict vient toujours de la fiche complète (`fetchProduct`).
 * - Limites : 10 recherches/min et 15 fiches/min par IP. Pas de recherche à chaque frappe.
 */
// Open Food Facts demande un contact joignable dans le User-Agent.
// À définir dans .env : EXPO_PUBLIC_OFF_CONTACT=… (inclus dans l'app au moment du build).
const CONTACT = process.env.EXPO_PUBLIC_OFF_CONTACT?.trim();
const USER_AGENT = CONTACT ? `CaPasse/0.1 (${CONTACT})` : 'CaPasse/0.1';
const TIMEOUT_MS = 15_000;

export interface ProductHit { code: string; name: string; brand: string; imageUrl?: string }

type Json = Record<string, unknown>;
const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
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
      // Les navigateurs gèrent eux-mêmes le User-Agent.
      headers: Platform.OS === 'web' ? undefined : { 'User-Agent': USER_AGENT },
    });
    if (res.status === 404) return { status: 0 };
    if (!res.ok) throw new Error(res.status === 429 || res.status === 503 ? 'Trop de recherches. Réessaie dans une minute.' : `Open Food Facts a répondu ${res.status}.`);
    return (await res.json()) as Json;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', abort);
  }
}

export const isBarcode = (s: string) => /^\d{8,14}$/.test(s.replace(/\s/g, ''));

export async function searchProducts(query: string, signal?: AbortSignal): Promise<ProductHit[]> {
  const q = canon(query); // retire aussi les caractères spéciaux de la syntaxe Lucene
  if (!q) return [];
  const fields = 'code,product_name,product_name_fr,brands,image_front_small_url';
  const data = await getJson(`https://search.openfoodfacts.org/search?q=${encodeURIComponent(q)}&langs=fr,en&page_size=20&fields=${fields}`, signal);
  if (!Array.isArray(data.hits)) throw new Error('Réponse inattendue d’Open Food Facts.');
  return (data.hits as Json[])
    .map((h) => ({
      code: str(h.code),
      name: str(h.product_name_fr) || str(h.product_name),
      brand: list(h.brands).map((b) => b.replace(/^[a-z]{2}:/, '')).join(', '),
      imageUrl: str(h.image_front_small_url) || undefined,
    }))
    .filter((h) => h.code && h.name);
}

/** Photo de face, en 400 px : française d'abord, puis la langue principale, puis la miniature. */
function frontImage(p: Json): string | undefined {
  const selected = (p.selected_images as Json | undefined)?.front as Json | undefined;
  const display = (selected?.display ?? {}) as Json;
  return str(display.fr) || str(p.image_front_url) || str(display.en) || str(p.image_url) || str(p.image_front_small_url) || undefined;
}

export function parseProduct(code: string, p: Json): Product {
  const fr = str(p.ingredients_text_fr);
  const en = str(p.ingredients_text_en);
  const original = str(p.ingredients_text);
  const lang = str(p.lang);
  return {
    code,
    name: str(p.product_name_fr) || str(p.product_name) || 'Produit sans nom',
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

/** `null` si le code-barres est inconnu. */
export async function fetchProduct(code: string, signal?: AbortSignal): Promise<Product | null> {
  const fields = 'code,lang,product_name,product_name_fr,brands,allergens_tags,traces_tags,ingredients_text,ingredients_text_fr,ingredients_text_en,image_front_small_url,image_front_url,image_url,selected_images,countries_tags';
  const data = await getJson(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=${fields}`, signal);
  if (data.status === 0 || typeof data.product !== 'object' || data.product === null) return null;
  return parseProduct(code, data.product as Json);
}
