import type { ReactNode } from 'react';
import { StyleSheet } from 'react-native';
import { FoodResults } from './FoodResults';
import { PackagedResults } from './PackagedResults';
import { RecentList } from './RecentList';
import { SuggestionChips } from './SuggestionChips';
import type { HomeSearch } from './useHomeSearch';

/** Scrolling part of the home screen: suggestions and recents while idle, results while typing. `noRecent`: shown when history is empty. */
export function HomeResults({ s, noRecent }: { s: HomeSearch; noRecent?: ReactNode }) {
  return (
    <>
      {!s.typing && (
        <>
          <SuggestionChips onExample={s.changeQuery} />
          <RecentList onQuery={s.rerun} empty={noRecent} />
        </>
      )}
      <FoodResults foods={s.foods} />
      {s.typing && <PackagedResults query={s.query} remote={s.remote} hasFoods={s.foods.length > 0} onSearch={() => s.openPackaged()} />}
    </>
  );
}

export const results = StyleSheet.create({
  content: { flexGrow: 1, paddingHorizontal: 20, paddingTop: 20, paddingBottom: 40, gap: 14 },
});
