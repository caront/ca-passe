import { StyleSheet } from 'react-native';
import { FoodResults } from './FoodResults';
import { PackagedResults } from './PackagedResults';
import { RecentList } from './RecentList';
import { SuggestionChips } from './SuggestionChips';
import type { HomeSearch } from './useHomeSearch';

/** Scrolling part of the home screen: suggestions and recents while idle, results while typing. */
export function HomeResults({ s }: { s: HomeSearch }) {
  return (
    <>
      {!s.typing && (
        <>
          <SuggestionChips onExample={s.changeQuery} />
          <RecentList onOpen={s.openRecent} />
        </>
      )}
      <FoodResults foods={s.foods} />
      {s.typing && <PackagedResults query={s.query} remote={s.remote} hasFoods={s.foods.length > 0} onSearch={() => s.openPackaged()} />}
    </>
  );
}

export const results = StyleSheet.create({
  content: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 40, gap: 14 },
});
