# Ça passe ?

A personal food allergy and intolerance checker, built with React Native (Expo SDK 58, TypeScript).

Pick your allergies and intolerances once, then search for a food or a dish, or scan a product's barcode. The app answers with one of four verdicts: **No**, **Careful**, **Check first** or **Likely yes**, and explains why for each item in your profile.

> **Prototype, not medical advice.** The local food database has not been validated by a professional. The label and the person who cooked the food always have the last word.

## Why "Ça passe ?"

In everyday French, and especially in Québec, *ça passe* ("it passes") means two things at once:

- **"Is it OK?"**: does it work, is it acceptable. *Ça passe ?* is the question you ask before going ahead.
- **"Does it go down well?"**: said about food your body tolerates. *Le lactose, ça passe pas* means "lactose doesn't agree with me."

So the name is the exact question you ask before eating something: *Can I eat this?* And the app's answer is just as short.

## Features

- **Profile**: Health Canada's priority allergens (including gluten sources and sulphites), FODMAP groups (fructose, lactose, fructans, GOS, sorbitol, mannitol, other polyols), and other intolerances (histamine, caffeine, glutamate). Free-text allergies are also supported ("kiwi", "citrus"…).
- **"What to check" finder**: type a food or a word from a label ("garlic", "E420") and the app suggests the right boxes.
- **Local food database**: common foods and dishes, works offline.
- **Packaged products** from [Open Food Facts](https://world.openfoodfacts.org): search by name or scan the barcode.
- **Ingredient lists**: photograph the list on a label, or choose a photo from the album. The text is read on the phone (Apple Vision on iOS, ML Kit on Android) and judged like a product. Needs a development build: Expo Go can't read text.
- **History and suggestions**: recent searches, and related foods based on what you looked up. Stored only on the phone.
- **French and English**, following the phone's language.

## Safety rules

The verdict engine (`src/domain/`) errs on the side of caution:

- Missing information is never a "yes": empty product page, unreadable language or unknown allergy all give **Check first**.
- A cooked dish never gets **Likely yes**, since recipes vary.
- A barcode with a wrong check digit is rejected, so a misread never shows another product's verdict.
- A photographed ingredient list never gets **Likely yes**: the camera can miss or misread a word.
- No verdict is shown until your profile has loaded.

## Run it

```bash
yarn install
yarn start
```

Scan the QR code with Expo Go, or press `i` (iOS simulator), `a` (Android) or `w` (browser).

Reading ingredient lists needs a native build, which Expo Go isn't. With an iPhone plugged in and Xcode installed:

```sh
npx expo run:ios --device
```

`tests/labels.html` has made-up labels to scan from a computer screen.

Optional: Open Food Facts asks apps to include a contact in their requests. Create a `.env` file (it is not committed):

```bash
EXPO_PUBLIC_OFF_CONTACT=you@example.com
```

## Develop

```bash
yarn test           # verdict engine, barcodes, suggestions, history, translations
yarn typecheck
yarn lint
yarn icons          # regenerate Phosphor icons after editing scripts/gen-icons.mjs
```

UI strings live in `src/i18n/locales/fr.json` and `en.json` (both must have the same keys). See `CLAUDE.md` for the project structure and the rules that must not be broken.

## Data sources

- **Common foods and dishes**: local SQLite database, `assets/foods.db`, built by `yarn foods` from a hand-curated seed (`scripts/foods/seed.json`) enriched with the [Open Food Facts](https://world.openfoodfacts.org) ingredients taxonomy (ODbL) and [Wikidata](https://www.wikidata.org) (CC0). Sources can only add allergens, families and aliases; every addition is listed in `scripts/foods/report.md`. FODMAP levels are based on Monash University thresholds and still need review by a dietitian.
- **Packaged products**: [Open Food Facts](https://world.openfoodfacts.org) (ODbL license), filled in by volunteers. Pages may be incomplete or out of date.
- **Icons**: [Phosphor](https://phosphoricons.com) (MIT license).

## Data and credits

- Packaged products come from [Open Food Facts](https://world.openfoodfacts.org) (© Open Food Facts contributors, [ODbL](https://opendatacommons.org/licenses/odbl/1-0/)), read live from its API.
- The local food database (`assets/foods.db`) is derived from the Open Food Facts ingredients taxonomy and [Wikidata](https://www.wikidata.org) (CC0). It is shared under the ODbL: see [DATA-LICENSE.md](DATA-LICENSE.md).
- The app shows these credits on the My profile screen.

## License

Code: [MIT](LICENSE). Food database: [ODbL](DATA-LICENSE.md).
