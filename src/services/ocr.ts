import { requireOptionalNativeModule } from 'expo';
import type { Rect } from '../domain/crop';
import { removeFile } from './labelPhotos';

/**
 * On-device text recognition: Apple Vision on iOS, Google ML Kit on Android. False in Expo Go and on the web,
 * which don't have the native module; importing `expo-text-extractor` there would throw, so it is loaded on use.
 */
export const canReadText = requireOptionalNativeModule('ExpoTextExtractor') !== null;

/**
 * Reads the text of a photo, or of one part of it, one line per row. Deletes the original photo and returns the
 * one that was read: the caller must save it or delete it.
 */
export async function readPhoto(uri: string, part: Rect | null): Promise<{ text: string; photo: string }> {
  let photo = uri;
  try {
    if (part) {
      photo = await crop(uri, part);
      removeFile(uri);
    }
    const { extractTextFromImage } = await import('expo-text-extractor');
    return { text: (await extractTextFromImage(photo)).join('\n'), photo };
  } catch (e) {
    removeFile(uri);
    removeFile(photo);
    throw e;
  }
}

async function crop(uri: string, { x, y, width, height }: Rect): Promise<string> {
  const { ImageManipulator, SaveFormat } = await import('expo-image-manipulator');
  const image = await ImageManipulator.manipulate(uri).crop({ originX: x, originY: y, width, height }).renderAsync();
  return (await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.95 })).uri;
}
