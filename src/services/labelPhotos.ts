import { Directory, File, Paths } from 'expo-file-system';

/**
 * Cropped photos of scanned ingredient lists, one per `label` entry of the history (`<id>.jpg`).
 * In the cache folder because it is left out of the iCloud backup, as `PRIVACY.md` promises. The system may empty
 * it when space runs low: a missing photo is normal, the text read is in the history.
 */
const folder = () => new Directory(Paths.cache, 'labels');
const fileOf = (id: string) => new File(folder(), `${id}.jpg`);

/** Moves a photo into the folder. A failure is ignored: the scan is worth keeping without its photo. */
export function saveLabelPhoto(id: string, uri: string) {
  try {
    folder().create({ intermediates: true, idempotent: true });
    new File(uri).moveSync(fileOf(id));
  } catch {
    removeFile(uri);
  }
}

/** Address of a saved photo. Never store it: the app's folder moves when the app is updated. */
export function labelPhoto(id: string): string | undefined {
  try {
    const file = fileOf(id);
    return file.exists ? file.uri : undefined;
  } catch {
    return undefined; // No file system on the web.
  }
}

/** Deletes the photos whose scan is no longer in the history. */
export function pruneLabelPhotos(ids: readonly string[]) {
  try {
    if (!folder().exists) return;
    const kept = new Set(ids.map((id) => `${id}.jpg`));
    for (const file of folder().list()) if (!kept.has(file.name)) file.delete();
  } catch {
    // Tried again at the next change of the history.
  }
}

export function removeFile(uri: string) {
  try {
    new File(uri).delete();
  } catch {
    // Already gone: the system also empties this cache folder.
  }
}
