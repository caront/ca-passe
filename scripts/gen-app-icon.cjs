// Génère les icônes de l'app depuis le bouclier Phosphor (licence MIT).
// Usage : npm i --no-save sharp@0.34 && node scripts/gen-app-icon.cjs .
// Écrit assets/*.png et les sources SVG dans assets/icon-source/.
const sharp = require('sharp');
const fs = require('fs');
const path = require('path');
const root = process.argv[2];
const src = fs.readFileSync(path.join(root, 'src/components/phosphor.ts'), 'utf8');
const P = JSON.parse(src.match(/export const PHOSPHOR = (\{.*\}) satisfies/s)[1]);
// Contour plein du bouclier (fond de la version duotone) + coche dessinée par-dessus.
const shield = P.shield.duotone.find(([, bg]) => bg)[0];
const CHECK = 'M86 124 L112 150 L170 92';
const INK = '#1E1B2E';
// Bouclier Phosphor : boîte ~ x 32-224, y 40-240, centre (128, 140).
const place = (scale, cy = 512) => `translate(${512 - 128 * scale} ${cy - 140 * scale}) scale(${scale})`;
const gradient = `
  <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#D6F6DD"/><stop offset="0.55" stop-color="#ACECF7"/><stop offset="1" stop-color="#DAC4F7"/>
  </linearGradient>
  <radialGradient id="glow" cx="0.25" cy="0.2" r="0.6">
    <stop offset="0" stop-color="#FFFFFF" stop-opacity="0.55"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/>
  </radialGradient>
  <filter id="shadow" filterUnits="userSpaceOnUse" x="0" y="0" width="1024" height="1024">
    <feDropShadow dx="0" dy="22" stdDeviation="26" flood-color="#4C3478" flood-opacity="0.28"/>
  </filter>`;
const bg = `<rect width="1024" height="1024" fill="url(#bg)"/><rect width="1024" height="1024" fill="url(#glow)"/>`;
const mark = (scale, fill, check, shadow = false) =>
  `<g${shadow ? ' filter="url(#shadow)"' : ''}><g transform="${place(scale, 520)}">` +
  `<path d="${shield}" fill="${fill}"/>` +
  (check ? `<path d="${CHECK}" fill="none" stroke="${check}" stroke-width="17" stroke-linecap="round" stroke-linejoin="round"/>` : '') +
  `</g></g>`;
const svg = (body, defs = gradient) => `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024"><defs>${defs}</defs>${body}</svg>`;

const files = {
  // iOS / défaut : plein cadre, sans transparence.
  icon: svg(`${bg}${mark(2.85, INK, '#D6F6DD', true)}`),
  // Android : le système découpe le premier plan ; il doit tenir dans le cercle central (~66 %).
  'android-foreground': svg(mark(2.15, INK, '#D6F6DD')),
  'android-background': svg(bg),
  // Monochrome : seule la forme compte ; la coche est creusée en transparent via un masque.
  'android-monochrome': svg(`<mask id="m"><rect width="1024" height="1024" fill="#fff"/><g transform="${place(2.15, 520)}"><path d="${CHECK}" fill="none" stroke="#000" stroke-width="17" stroke-linecap="round" stroke-linejoin="round"/></g></mask><g mask="url(#m)">${mark(2.15, '#000000')}</g>`),
  splash: svg(mark(2.6, INK, '#D6F6DD')),
};
(async () => {
  for (const [name, s] of Object.entries(files)) fs.writeFileSync(path.join(root, 'assets/icon-source', `${name}.svg`), s);
  const a = (f) => path.join(root, 'assets', f);
  const r = (name) => sharp(Buffer.from(files[name]), { density: 144 }).resize(1024, 1024);
  await r('icon').flatten({ background: '#D6F6DD' }).removeAlpha().png().toFile(a('icon.png'));
  await r('android-foreground').resize(512, 512).png().toFile(a('android-icon-foreground.png'));
  await r('android-background').resize(512, 512).flatten({ background: '#D6F6DD' }).png().toFile(a('android-icon-background.png'));
  await r('android-monochrome').resize(432, 432).png().toFile(a('android-icon-monochrome.png'));
  await r('splash').png().toFile(a('splash-icon.png'));
  await r('icon').flatten({ background: '#D6F6DD' }).resize(48, 48).png().toFile(a('favicon.png'));
  console.log('ok');
})();
