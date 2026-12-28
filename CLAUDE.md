@AGENTS.md

# Ça passe ? — context

POC of a personal food-allergy app. UI in French (Québec) using the informal "tu", with an English version picked from the phone's language.

## Package manager

Yarn (classic): `yarn.lock` only, no `package-lock.json`. Add packages with `npx @expo/agent-cli install <pkg>` (it uses Yarn here).

## Rules not to break

1. **Missing information is never a "yes".** Empty product page, unreadable language, unknown allergy, cooked dish → `confirmer`.
2. A dish (`kind: 'recette'`) never returns `ok`.
3. Open Food Facts search (`search.openfoodfacts.org`) does not return allergens, even when requested in `fields`. No verdict in the results list: always go through `fetchProduct`.
4. No Open Food Facts search on every keystroke: 10 searches/min and 15 product fetches/min per IP.
5. No verdict until the profile is loaded (`status === 'ready'`).
6. FODMAP and other intolerances (`group: 'fodmap' | 'intolerance'`): traces don't count, and a custom allergy ("pomme") never creates a "same family" link to them. A food without FODMAP / intolerance rows is considered low: every new food in `scripts/foods/seed.json` must have `fodmap` and `intolerances` (`{}` when low; the build refuses a food without them).
7. A photographed ingredient list (`Product.labelText`) never returns `ok`: text recognition misses and misreads words, even on a clean label ("ŒUFS" → "CUFS").

Tests in `tests/verdict.test.ts` cover 1 and 2, `tests/label.test.ts` covers 7 (and checks `tests/labels.html`, a page of made-up labels to scan from a screen). A scanned code with a wrong check digit is rejected (`tests/barcode.test.ts`): a misread would show another product's verdict. Any change to `domain/` must go through them.

## Structure

- `src/domain/`: pure logic, no React. `allergens.ts` (keywords, false friends), `foods.ts` (schema, queries and checks for the local database `assets/foods.db`; a wrong id throws; no expo-sqlite import, so tests stay in Node), `verdict.ts` (engine + search), `text.ts`, `barcode.ts` (check digit, UPC-E → UPC-A), `label.ts` (text read on a label → `Product`: cut words, missed periods, misread "œuf"), `suggest.ts` ("what to check" search on the profile screen), `history.ts` (history capped at 15, suggestions of related foods).
- `src/i18n/`: UI strings (i18n-js). `locales/fr.json` and `locales/en.json` (same keys, checked by `tests/i18n.test.ts`), `app/*.json` for the iOS app name and camera permission. `index.ts` has no native module (usable from `domain/` and tests); `device.ts` applies the phone's language (French if `fr`, otherwise English). Every new displayed string goes through `t()`.
- `src/services/openFoodFacts.ts`: API. Product name, photo and displayed ingredients follow the app language; the verdict always reads both French and English ingredient lists.
- `src/services/ocr.ts`: `readPhoto()` crops a photo to the scanner's frame (`cropToFrame()` in `domain/crop.ts`, `expo-image-manipulator`), reads it on the device with `expo-text-extractor` (Apple Vision on iOS, ML Kit on Android). Expo Go doesn't have this native module: `canReadText` is false there and the scanner says so. `src/services/labelPhotos.ts` keeps the cropped photos in the cache folder (not backed up, as `PRIVACY.md` says; the system may delete them), named after their history entry; `HistoryProvider` deletes those that left the history.
- `scripts/foods/`: `yarn foods` builds `assets/foods.db` (never edit the `.db` by hand). `seed.json` is the hand-curated list (one food per line: kind, allergens, FODMAP, intolerances, `off` = Open Food Facts ingredient id or null). `build.ts` enriches it from the Open Food Facts ingredients taxonomy (English name, synonyms as aliases, allergens inherited from parents, families) and Wikidata (taxon tree → botanical families). Sources only add, or move `may` → `contains`, never remove; refuse an addition with the food's `ignore` + reason. Downloads are cached in `scripts/foods/.cache/` (`--refresh` to redownload). Review `scripts/foods/report.md` and run `yarn test` after each build. The database is shared under the ODbL (`DATA-LICENSE.md`, share-alike from Open Food Facts); the credits on the My profile screen (`profile/DataCredits.tsx`) are required: keep them.
- `src/state/foods.tsx`: opens `assets/foods.db` with expo-sqlite (`forceOverwrite`: read-only data, each app update ships its copy) and loads it before any screen. Tests load it with `node:sqlite` (`tests/loadFoods.ts`, imported first).
- `src/state/profile.tsx`: allergies, stored on the device with AsyncStorage. For rule 5, lists use `useJudgeableProfile()` (`null` until the profile is loaded and not empty); `aliment/[id]` and `produit/[code]` check `status` and `isProfileEmpty()` themselves. Any new place that shows a verdict must do one or the other.
- `src/state/settings.tsx`: settings on the device: `welcomed` (used by `useOnboarding()`) and `searchBar: 'top' | 'bottom'`. `searchBar` is currently ignored: `index` always renders `search/SearchBottomScreen`. `search/SearchTopScreen` and its switch `profile/DisplaySettings` are kept on purpose but not used; to bring them back, pick the screen from `useSettings()` in `index` and put the switch back in `allergies`. Both screens share `useHomeSearch` and `HomeResults`; the bottom one floats `SearchBar` over the results, above the keyboard, with `KeyboardStickyView` (react-native-keyboard-controller, in Expo Go; `KeyboardProvider` in the root layout).
- `src/state/onboarding.ts`: `useOnboarding()` decides when the welcome screens show (first launch, or after erasing everything): empty profile and `welcomed` not set in the settings. `Screens` in the root layout guards the routes with `Stack.Protected`: either `welcome` + `setup`, or the app. Never navigate between the two groups by hand; `finish()` and `restart()` switch them. A profile that can't be read doesn't bring up the welcome (home shows the error).
- `src/state/splash.ts`: `useSplashGone()`, for animations that must wait until the splash no longer covers them.
- `src/state/history.tsx`: history (opened foods, found products, scanned ingredient lists with their text, packaged-product searches), on the device. No verdict is ever stored: it is recomputed with the current profile, and only for the local database.
- `src/components/`: `theme.ts` (pastel palette, text always `ink` for contrast), `ui.tsx` (PressableScale, Appear, Button, CheckMark, SearchField, VerdictBadge, haptics), `icons.tsx` + `phosphor.ts` (Phosphor icons; run `yarn icons` after adding a name in `scripts/gen-icons.mjs`).
  - `CompactHeader.tsx`: slim header the big title shrinks into, driven by scroll position (verdict and profile screens). The screen's title row must use `titleRow` and `HEADER_TOP` so the swap can't be seen.
  - `verdict/`: food and product screens (`VerdictScreen`, `VerdictHero`, `VerdictBar` = its compact header, `ProductPhoto`, `ReasonList`, `InfoBlock`, `MessageScreen`, `ProductView` = fetches a product and shows its verdict, for `produit/[code]` and the scanner, `sheet.ts` = `SheetContext`, set around these screens when they are inside a sheet: top space and where Back goes, `BackButton`/`goBack`).
  - `search/`: sections of the Search screen (`SearchHeader`, `RecentList`, `EmptyRecent` = arrow to the bottom search bar while history is empty, drawn each time home is entered, `SuggestionChips`, `FoodResults`, `PackagedResults`, shared styles).
  - `profile/`: sections of the My profile screen (`ProfileHeader`, `ProfileBar` = its compact header, `Finder`, `GroupSection`, `CheckRow`, `CustomAllergies`, `AboutLinks` = links to `PRIVACY.md` (required by Apple; update it when what the app stores or sends changes) and `SUPPORT.md` on GitHub, whose `English` / `Français` headings must stay, `ClearData` = erase profile and history after a confirmation, then back to the welcome, groups and shared styles).
- Splash: native splash (expo-splash-screen, mint background + `assets/splash-icon.png`), then `AnimatedSplash.tsx` draws the same logo at the same spot and animates it until the profile is loaded. Logo layout lives in `scripts/gen-app-icon.cjs`; keep `LoadingLogo.tsx` coordinates and `AnimatedSplash`'s width (`imageWidth` in app.json) in sync with it. `LoadingLogo` (same animation, any size, `backdrop` = color behind it) is also every loading state: `MessageScreen busy` and the packaged-product search. With `every`, it stays still and plays once per interval (home title; `paused` while another screen covers home). After each scan the bowl morphs into a random food of `FOOD_ICON_LIST` (`morph.ts`, on shapes from the generated `foodShapes.ts`: add a food to `FOODS` in `scripts/gen-icons.mjs`, run `yarn icons`, then add it to the list). It always starts as the bowl, and never changes with Reduce Motion.
- Hero effect: `ZoomLink` opens food and product screens with Expo Router's native zoom (`Link.AppleZoom`, alpha, iOS 18+; normal push elsewhere). Targets: `verdict/ProductPhoto`, else the colored block of `VerdictHero`. The product route's `name`/`brand`/`image` params are a loading preview, never used for a verdict. Its Slot throws on arrays of styles: flatten first.
- React Compiler is on (`experiments.reactCompiler` in app.json): no manual `memo`/`useMemo`. A component that must run on every render needs `'use no memo'` (see `Loader` in `state/foods.tsx`).
- Custom allergies: `termInfo()` in `verdict.ts` scans the whole database once per term and remembers it until foods are reloaded (`foodsRevision()`). Don't scan `FOODS` per food judged.
- Animations: Reanimated (`.set()`/`.get()` on shared values, required by the React Compiler lint). They follow the system's "Reduce Motion" setting.
- `src/app/`: Expo Router screens, one Stack, no tab bar. `index` (Search, home; gear button → profile), `allergies` (My profile, back button), `aliment/[id]`, `produit/[code]`, `allergene/[id]` (sheet opened from a row of `ReasonList`: what the allergen or FODMAP is; texts in `allergens.*.about` and `groups.*.about`), `welcome` (what the app does) and `setup` (`Finder` and the checkbox groups of My profile inside `DraftProfileProvider`: `useProfile()` there is a draft, saved on Done; can be skipped), `scanner` (expo-camera in a form sheet; on the first valid code the product replaces the camera inside the sheet, and Back returns to the camera; products opened from a list keep their full page; its "Ingredients" mode (`?mode=label` opens it directly, as an unknown barcode offers) photographs a list and pushes `produit/etiquette`, which shows the verdict, the photo and the text read from its `label` history entry: only the entry's id is in the route).

## Known limits

- Local database not validated; review it before anyone else uses the app.
- Local foods show their English name in the English UI (`foodName()`; `name_en` in the seed, else Open Food Facts), and search matches French and English names in both languages. Recipes exist in both (`base`, `base_en`; the build refuses one without the other): `foodBase()` for display, and custom allergies are looked for in both. Families stay in French.
- Keyword detection doesn't understand negations, except "sans gluten" and a few `ignore` cases. It therefore errs toward "no".
- Free-text allergies are not translated: a product with English-only ingredients stays `confirmer`.
- Open Food Facts contact: `EXPO_PUBLIC_OFF_CONTACT` in `.env` (not committed). Without it, the User-Agent has no contact.
- FODMAP: per-food classification recalled from Monash thresholds, to be validated by a dietitian. Products give no quantities: a named FODMAP ingredient gives "no", even at the end of the list.
- Allergen and FODMAP descriptions (`about` texts) are written from general knowledge, to be validated by a dietitian.
- Other intolerances: histamine, caffeine, glutamate. No salicylates or amines other than histamine: keyword detection isn't reliable for them.

## Possible next steps

Favorites, severity per allergy, multiple profiles.
