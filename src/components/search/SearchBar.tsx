import { StyleSheet } from 'react-native';
import { t } from '../../i18n';
import { Icon } from '../icons';
import { color, radius } from '../theme';
import { PressableScale, SearchField } from '../ui';

/** Search field with the scan button, under the title or docked at the bottom (see `useSettings`). */
export function SearchBar({ query, onChangeQuery, onSubmit, onScan }: {
  query: string; onChangeQuery: (text: string) => void; onSubmit: () => void; onScan: () => void;
}) {
  return (
    <SearchField
      value={query} onChangeText={onChangeQuery} onSubmit={onSubmit}
      placeholder={t('search.placeholder')} label={t('search.fieldLabel')} testID="home-search"
      right={(
        <PressableScale onPress={onScan} accessibilityRole="button" accessibilityLabel={t('search.scanButton')} hitSlop={8} style={styles.scan}>
          <Icon name="barcode" size={24} color="#FFFFFF" weight="bold" />
        </PressableScale>
      )}
    />
  );
}

const styles = StyleSheet.create({
  scan: { width: 46, height: 46, borderRadius: radius.pill, backgroundColor: color.ink, alignItems: 'center', justifyContent: 'center' },
});
