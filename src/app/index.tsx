import { SearchBottomScreen } from '../components/search/SearchBottomScreen';
import { SearchTopScreen } from '../components/search/SearchTopScreen';
import { useSettings } from '../state/settings';

/** Home: search. Two layouts, picked on My profile (Display). */
export default function SearchScreen() {
  const { settings } = useSettings();
  return settings.searchBar === 'bottom' ? <SearchBottomScreen /> : <SearchTopScreen />;
}
