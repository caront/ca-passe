import { Linking } from 'react-native';
import { ScannerCamera } from '../components/scanner/ScannerCamera';
import { useScanner } from '../components/scanner/useScanner';
import { goBack } from '../components/verdict/BackButton';
import { MessageScreen } from '../components/verdict/MessageScreen';
import { ProductView } from '../components/verdict/ProductView';
import { SheetContext } from '../components/verdict/sheet';
import { t } from '../i18n';

const IN_SHEET = { onBack: goBack };

export default function ScannerScreen() {
  return (
    <SheetContext value={IN_SHEET}>
      <Scanner />
    </SheetContext>
  );
}

function Scanner() {
  const { state, requestPermission, restart, scanIngredients, ...camera } = useScanner();

  switch (state.status) {
    case 'loading':
      return <MessageScreen title={t('scanner.opening')} busy />;
    case 'no-permission':
      return state.canAsk ? (
        <MessageScreen
          icon="camera" title={t('scanner.accessTitle')} body={t('scanner.accessBody')}
          action={{ label: t('scanner.allow'), onPress: requestPermission }}
        />
      ) : (
        <MessageScreen
          icon="camera" title={t('scanner.deniedTitle')} body={t('scanner.deniedBody')}
          action={{ label: t('scanner.openSettings'), onPress: () => Linking.openSettings() }}
        />
      );
    case 'no-camera':
      return (
        <MessageScreen
          icon="camera" title={t('scanner.noCameraTitle')} body={t('scanner.noCameraBody')}
          action={{ label: t('common.retry'), onPress: restart }}
        />
      );
    case 'product':
      return (
        <SheetContext value={{ onBack: restart }}>
          <ProductView code={state.code} onScanLabel={() => scanIngredients(state.code)} />
        </SheetContext>
      );
    default:
      return <ScannerCamera status={state.status} {...camera} />;
  }
}
