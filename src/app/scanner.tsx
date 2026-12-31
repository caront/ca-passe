import { Linking } from 'react-native';
import { ScannerCamera } from '../components/scanner/ScannerCamera';
import { useScanner } from '../components/scanner/useScanner';
import { goBack } from '../components/verdict/BackButton';
import { MessageScreen } from '../components/verdict/MessageScreen';
import { ProductView } from '../components/verdict/ProductView';
import { SheetContext } from '../components/verdict/sheet';
import { t } from '../i18n';
import { canPickPhoto } from '../services/album';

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
  // No camera needed: offered wherever the camera can't be used.
  const album = canPickPhoto ? { label: t('scanner.album'), onPress: camera.choosePhoto } : undefined;

  switch (state.status) {
    case 'loading':
      return <MessageScreen title={t('scanner.opening')} busy />;
    case 'no-permission':
      return state.canAsk ? (
        <MessageScreen
          icon="camera" title={t('scanner.accessTitle')} body={t('scanner.accessBody')}
          action={{ label: t('scanner.allow'), onPress: requestPermission }} secondary={album}
        />
      ) : (
        <MessageScreen
          icon="camera" title={t('scanner.deniedTitle')} body={t('scanner.deniedBody')}
          action={{ label: t('scanner.openSettings'), onPress: () => Linking.openSettings() }} secondary={album}
        />
      );
    case 'no-camera':
      return (
        <MessageScreen
          icon="camera" title={t('scanner.noCameraTitle')} body={t('scanner.noCameraBody')}
          action={{ label: t('common.retry'), onPress: restart }} secondary={album}
        />
      );
    case 'reading-album':
      return <MessageScreen title={t('scanner.reading')} busy />;
    case 'album-error':
      return (
        <SheetContext value={{ onBack: restart }}>
          <MessageScreen
            icon="album" title={t('scanner.albumErrorTitle')} body={t('scanner.albumErrorBody')}
            action={{ label: t('scanner.albumAgain'), onPress: camera.choosePhoto }} secondary={{ label: t('scanner.useCamera'), onPress: restart }}
          />
        </SheetContext>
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
