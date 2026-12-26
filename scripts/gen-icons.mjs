// Extrait les tracés des icônes Phosphor (https://phosphoricons.com, licence MIT) utilisées par l'app.
// Usage : node scripts/gen-icons.mjs  → réécrit src/components/phosphor.ts
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const ICONS = {
  search: 'MagnifyingGlass', clear: 'XCircle', close: 'X', barcode: 'Barcode', camera: 'Camera',
  shield: 'ShieldCheck', back: 'CaretLeft', chevron: 'CaretRight', arrow: 'ArrowRight',
  ok: 'CheckCircle', non: 'XCircle', attention: 'Warning', confirmer: 'Question',
  checked: 'CheckSquare', unchecked: 'Square', torch: 'Flashlight', add: 'PlusCircle', trash: 'Trash',
  package: 'Package', food: 'ForkKnife', info: 'Info', sparkle: 'Sparkle', offline: 'WifiSlash', leaf: 'Leaf',
};
const WEIGHTS = ['regular', 'bold', 'fill', 'duotone'];
const dir = new URL('../node_modules/phosphor-react-native/src/defs/', import.meta.url).pathname;

const out = {};
for (const [key, file] of Object.entries(ICONS)) {
  const src = readFileSync(join(dir, `${file}.tsx`), 'utf8');
  out[key] = {};
  for (const w of WEIGHTS) {
    const start = src.indexOf(`'${w}',`);
    const end = src.indexOf("\n  [\n    '", start + 1);
    const block = src.slice(start, end === -1 ? undefined : end);
    // [tracé, estFond] : en duotone, le fond porte `opacity`.
    out[key][w] = [...block.matchAll(/<Path\s+d="([^"]+)"([^>]*)\/>/g)].map((m) => (/opacity/.test(m[2]) ? [m[1], 1] : [m[1]]));
    if (out[key][w].length === 0) throw new Error(`${file} ${w} : aucun tracé`);
  }
}

writeFileSync(
  new URL('../src/components/phosphor.ts', import.meta.url),
  `/* Généré par scripts/gen-icons.mjs depuis phosphor-react-native. Icônes Phosphor, licence MIT. Ne pas modifier à la main. */\n` +
  `export type PhosphorWeight = ${WEIGHTS.map((w) => `'${w}'`).join(' | ')};\n` +
  `export type PhosphorPath = [d: string, background?: 1];\n` +
  `export const PHOSPHOR = ${JSON.stringify(out)} satisfies Record<string, Record<PhosphorWeight, PhosphorPath[]>>;\n`,
);
console.log(`${Object.keys(out).length} icônes écrites.`);
