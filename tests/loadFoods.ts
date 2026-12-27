// Loads assets/foods.db into the domain, the way the app does at startup (src/state/foods.tsx).
// Import it first in every test file that uses foods.
import { DatabaseSync } from 'node:sqlite';
import { FOOD_QUERIES, loadFoods, type FoodRows } from '../src/domain/foods';

const db = new DatabaseSync(new URL('../assets/foods.db', import.meta.url).pathname, { readOnly: true });
const read = <K extends keyof FoodRows>(k: K) => db.prepare(FOOD_QUERIES[k]).all() as unknown as FoodRows[K];
loadFoods({ foods: read('foods'), aliases: read('aliases'), families: read('families'), allergens: read('allergens') });
db.close();
