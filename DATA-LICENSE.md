# Data license

## Food database

The food database of Ça passe ? is made available under the
[Open Database License (ODbL) v1.0](https://opendatacommons.org/licenses/odbl/1-0/).
Any rights in its individual contents are licensed under the
[Database Contents License (DbCL) v1.0](https://opendatacommons.org/licenses/dbcl/1-0/).

It covers:

- `assets/foods.db`: the SQLite database shipped in the app.
- `scripts/foods/seed.json`: the hand-curated list it is built from.
- `scripts/foods/report.md`: what each source added.

You may copy, share and adapt the database, including for commercial use, as long as you credit the sources below,
keep this license, and share any database you derive from it under the ODbL too.

The script that builds it (`scripts/foods/build.ts`, `sources.ts`, under the MIT license) lets anyone
rebuild it with `yarn foods`.

The database is a list of common foods with their usual allergens, FODMAP and intolerance classification.
It is not validated by a health professional: don't rely on it for medical decisions.

## Sources

- **Open Food Facts** — ingredients taxonomy (English names, synonyms, allergens, categories).
  © Open Food Facts contributors, [ODbL v1.0](https://opendatacommons.org/licenses/odbl/1-0/).
  <https://world.openfoodfacts.org>
- **Wikidata** — taxon tree of foods (botanical families). Public domain,
  [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). <https://www.wikidata.org>

## Product data in the app

When you scan or search a packaged product, the app reads it live from Open Food Facts
(© Open Food Facts contributors, ODbL v1.0). It doesn't store or redistribute it.

## Code

This file covers data only. The app's source code, including the build script, is under the MIT license: see [LICENSE](LICENSE).
