import { StyleSheet } from 'react-native';
import { t } from '../../i18n';
import { Icon } from '../icons';
import { color, palette, radius } from '../theme';
import { PressableScale, SearchField } from '../ui';

/** Search field with the scan button, floating at the bottom (or under the title in `SearchTopScreen`). */
export function SearchBar({ query, onChangeQuery, onSubmit, onScan }: {
  query: string; onChangeQuery: (text: string) => void; onSubmit: () => void; onScan: () => void;
}) {
  return (
    <SearchField
      value={query} onChangeText={onChangeQuery} onSubmit={onSubmit}
      placeholder={t('search.placeholder')} label={t('search.fieldLabel')} testID="home-search"
      right={(
        <PressableScale onPress={onScan} accessibilityRole="button" accessibilityLabel={t('search.scanButton')} hitSlop={8} style={styles.scan}>
          <Icon name="barcode" size={24} color={color.ink}  tone={palette.mint} />
        </PressableScale>
      )}
    />
  );
}

const styles = StyleSheet.create({
  scan: { width: 46, height: 46, borderRadius: radius.pill,  alignItems: 'center', justifyContent: 'center' },
});
