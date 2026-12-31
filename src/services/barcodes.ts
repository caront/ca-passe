import { requireOptionalNativeModule } from 'expo';
import { Platform } from 'react-native';
import { normalizeScannedCode } from '../domain/barcode';

interface Barcode { type: string; data: string }

/** `modules/barcode-image`, iOS only: there, expo-camera finds nothing but QR codes in a photo. */
const native = requireOptionalNativeModule<{ readBarcodes(uri: string): Promise<Barcode[]> }>('BarcodeImage');

/** Product codes shown by a saved photo, without the misread ones. Read on the device. */
export async function readBarcodes(uri: string): Promise<string[]> {
  const found = Platform.OS === 'ios' ? await native?.readBarcodes(uri) ?? [] : await scanWithCamera(uri);
  return found.flatMap(({ type, data }) => normalizeScannedCode(type, data) ?? []);
}

async function scanWithCamera(uri: string): Promise<Barcode[]> {
  const { scanFromURLAsync } = await import('expo-camera');
  return scanFromURLAsync(uri, ['ean13', 'ean8', 'upc_a', 'upc_e']);
}
