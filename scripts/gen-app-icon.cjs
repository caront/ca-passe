// Generates the app icons from four Phosphor icons (MIT license):
// BowlFood (the food), MagnifyingGlass (checking it), CheckCircle (the answer) and Sparkle (accent).
// Usage: needs sharp, which is not a project dependency:
//   npm install --prefix /tmp/sharp sharp@0.34 && NODE_PATH=/tmp/sharp/node_modules node scripts/gen-app-icon.cjs .
// Writes assets/*.png and the SVG sources to assets/icon-source/.
const sharp = require('sharp');
const fs = require('fs');
const path = require('path');
const root = process.argv[2];
const src = fs.readFileSync(path.join(root, 'src/components/phosphor.ts'), 'utf8');
const P = JSON.parse(src.match(/export const PHOSPHOR = (\{.*\}) satisfies/s)[1]);
const d = (name, weight) => P[name][weight].map(([p]) => p);

const INK = '#1E1B2E';
const MINT = '#D6F6DD';
const COTTON = '#F4989C';

/** Places a 256×256 Phosphor icon so its point (cx, cy) lands on (x, y), at `scale`. */
const at = (x, y, scale, cx = 128, cy = 128) => `translate(${x - cx * scale} ${y - cy * scale}) scale(${scale})`;
const paths = (list, fill) => list.map((p) => `<path d="${p}" fill="${fill}"/>`).join('');

/**
 * The mark, drawn on a 1024 canvas around its center (512, 512).
 */
function mark({ ink = INK, lens = MINT, check = INK, sparkle = COTTON } = {}) {
  // Magnifier lens: center (112, 112) in the icon grid, outer radius ~92 in the bold weight.
  const glass = { x: 640, y: 410, s: 2.05 };
  return (
    // Bowl, lower left.
    `<g transform="${at(440, 610, 2.55, 128, 124)}">${paths(d('bowl', 'fill'), ink)}</g>` +
    // Lens backing hides the bowl behind the glass.
    `<circle cx="${glass.x}" cy="${glass.y}" r="${84 * glass.s}" fill="${lens}"/>` +
    `<g transform="${at(glass.x, glass.y, glass.s, 112, 112)}">${paths(d('search', 'bold'), ink)}</g>` +
    // Check circle inside the lens.
    `<g transform="${at(glass.x, glass.y, 0.98)}">${paths(d('ok', 'fill'), check)}</g>` +
    // Sparkle, top left.
    `<g transform="${at(250, 250, 0.95)}">${paths(d('sparkle', 'fill'), sparkle)}</g>`
  );
}

/** Scales the 1024 mark around the canvas center (Android safe zone, splash). */
const fit = (k, body) => `<g transform="translate(${512 - 512 * k} ${512 - 512 * k}) scale(${k})">${body}</g>`;

/** Flat background, same as the splash and `adaptiveIcon.backgroundColor` in app.json. */
const bg = `<rect width="1024" height="1024" fill="${MINT}"/>`;
const svg = (body) => `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">${body}</svg>`;

const files = {
  // iOS / default: full bleed, no transparency.
  icon: svg(bg + fit(0.92, mark())),
  // Android: the system draws the flat background and crops the foreground; it must fit in the central circle (~66%).
  'android-foreground': svg(fit(0.68, mark())),
  splash: svg(fit(0.85, mark())),
};
// Monochrome: only the shape matters; the check is cut out so it reads inside the lens.
files['android-monochrome'] = svg(
  `<mask id="m"><rect width="1024" height="1024" fill="#000"/>${fit(0.68, mark({ ink: '#fff', lens: '#fff', check: '#000', sparkle: '#fff' }))}</mask>` +
  `<rect width="1024" height="1024" fill="#000" mask="url(#m)"/>`,
);

(async () => {
  for (const [name, s] of Object.entries(files)) fs.writeFileSync(path.join(root, 'assets/icon-source', `${name}.svg`), s);
  const a = (f) => path.join(root, 'assets', f);
  const r = (name) => sharp(Buffer.from(files[name]), { density: 144 }).resize(1024, 1024);
  await r('icon').flatten({ background: MINT }).removeAlpha().png().toFile(a('icon.png'));
  await r('android-foreground').resize(512, 512).png().toFile(a('android-icon-foreground.png'));
  await r('android-monochrome').resize(432, 432).png().toFile(a('android-icon-monochrome.png'));
  await r('splash').png().toFile(a('splash-icon.png'));
  await r('icon').flatten({ background: MINT }).resize(48, 48).png().toFile(a('favicon.png'));
  console.log('ok');
})();
