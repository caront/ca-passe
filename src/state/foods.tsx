import { SQLiteProvider, useSQLiteContext } from 'expo-sqlite';
import { Suspense, type ReactNode } from 'react';
import { FOOD_QUERIES, FOODS, loadFoods, type FoodRows } from '../domain/foods';

const FOODS_DB = require('../../assets/foods.db');

/**
 * Reads every food before anything that uses `FOODS` renders. Checked on every render, not once:
 * when Fast Refresh re-runs `domain/foods.ts`, its list starts empty again and must be refilled,
 * or every search would answer "not in the database" and the history would drop its foods.
 */
function Loader({ children }: { children: ReactNode }) {
  // React Compiler would skip the check below when nothing it tracks has changed.
  'use no memo';
  const db = useSQLiteContext();
  if (FOODS.length === 0) {
    const read = <K extends keyof FoodRows>(k: K) => db.getAllSync(FOOD_QUERIES[k]) as FoodRows[K];
    loadFoods({ foods: read('foods'), aliases: read('aliases'), families: read('families'), allergens: read('allergens') });
  }
  return children;
}

/**
 * Opens the bundled food database (`assets/foods.db`) and loads it into the domain.
 * Children render only once foods are loaded: the history drops entries whose food it can't find,
 * so it must never see an empty list. Meanwhile the native splash stays up (see `AnimatedSplash`).
 * `forceOverwrite`: the database is read-only reference data, so every app update ships its own copy.
 */
export function FoodsProvider({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={null}>
      <SQLiteProvider databaseName="foods.db" assetSource={{ assetId: FOODS_DB, forceOverwrite: true }} useSuspense>
        <Loader>{children}</Loader>
      </SQLiteProvider>
    </Suspense>
  );
}
