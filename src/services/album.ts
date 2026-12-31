import { requireOptionalNativeModule } from 'expo';
import { removeFile } from './labelPhotos';
import { canReadText } from './ocr';

/** False when the installed app has no photo picker, or can't read what a photo shows (Expo Go, web). */
export const canPickPhoto = canReadText && requireOptionalNativeModule('ExponentImagePicker') !== null;

/** Longest side kept, in pixels: enough for small print, without the weight of a 48-megapixel photo. */
const MAX_SIDE = 4000;

/**
 * Opens the phone's photo picker, which needs no permission: the app only receives the chosen photo.
 * Returns its address, or null if none was chosen.
 */
export async function pickPhoto(): Promise<string | null> {
  const { launchImageLibraryAsync } = await import('expo-image-picker');
  const { assets } = await launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1, exif: false });
  return assets?.[0]?.uri ?? null;
}

/**
 * An upright JPEG of a picked photo: text and barcode readers ignore the rotation written in the file.
 * Deletes the picked file, which is a copy: the photo in the album is never touched.
 */
export async function preparePhoto(uri: string): Promise<string> {
  try {
    const { ImageManipulator, SaveFormat } = await import('expo-image-manipulator');
    let image = await ImageManipulator.manipulate(uri).renderAsync();
    if (Math.max(image.width, image.height) > MAX_SIDE) {
      image = await ImageManipulator.manipulate(image)
        .resize(image.width > image.height ? { width: MAX_SIDE } : { height: MAX_SIDE }).renderAsync();
    }
    return (await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.95 })).uri;
  } finally {
    removeFile(uri);
  }
}
