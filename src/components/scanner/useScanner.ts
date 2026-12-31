import { useCameraPermissions, type BarcodeScanningResult, type CameraView } from 'expo-camera';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { normalizeScannedCode } from '../../domain/barcode';
import { cropToFrame, type Rect } from '../../domain/crop';
import { codeInFrame, photoContent, singleCode, type SeenCode } from '../../domain/photo';
import { pickPhoto, preparePhoto } from '../../services/album';
import { readBarcodes } from '../../services/barcodes';
import { removeFile, saveLabelPhoto } from '../../services/labelPhotos';
import { canReadText, readPhoto } from '../../services/ocr';
import { useHistory } from '../../state/history';
import { haptic } from '../ui';
import { labelHref } from '../ZoomLink';

/** What the scanner shows in place of the camera. Doesn't need the permission: the photo may come from the album. */
type ResultState =
  /** A photo of the album was chosen: finding out what it shows. */
  | { status: 'reading-album' }
  /** That photo showed nothing useful. */
  | { status: 'album-error' }
  /** The photo showed this barcode: its product replaces the camera. */
  | { status: 'product'; code: string };

/** What the camera is doing, once it is allowed. */
type CameraState =
  | { status: 'starting' }
  | { status: 'ready' }
  /** A photo was taken: finding out what it shows. */
  | { status: 'reading' }
  /** The photo showed nothing useful. Another one can be taken. */
  | { status: 'error' }
  /** The camera couldn't start. */
  | { status: 'no-camera' };

export type ScannerState =
  /** The permission isn't known yet. */
  | { status: 'loading' }
  /** `canAsk`: false once refused for good, only the phone's Settings can change it. */
  | { status: 'no-permission'; canAsk: boolean }
  | CameraState
  | ResultState;

/** A barcode seen this long before the photo is still in it. */
const SEEN_MS = 1000;
const NOT_MEASURED: Rect = { x: 0, y: 0, width: 0, height: 0 };

/** State and actions of the scanner: takes a photo, then opens the product or the ingredient list it shows. */
export function useScanner() {
  const { record } = useHistory();
  const [permission, requestPermission] = useCameraPermissions();
  const [camera, setCamera] = useState<CameraState>({ status: 'starting' });
  const [result, setResult] = useState<ResultState | null>(null);
  const cameraRef = useRef<CameraView>(null);
  const closed = useRef(false);
  const picking = useRef(false);
  // Both measured in the screen, which the camera fills: only what is in the frame is read.
  const view = useRef(NOT_MEASURED);
  const frame = useRef(NOT_MEASURED);
  /** Barcodes seen in the last moments: a photo itself can only be searched for QR codes on iOS. */
  const seen = useRef<SeenCode[]>([]);
  // A product without ingredients: a photo that also shows its code must not open it again.
  const params = useLocalSearchParams<{ without?: string }>();
  const without = useRef(params.without ?? '');

  useEffect(() => {
    closed.current = false;
    return () => { closed.current = true; };
  }, []);

  /** Back to the camera, after a result or a failure. */
  const restart = () => {
    seen.current = [];
    setResult(null);
    setCamera({ status: 'starting' });
  };

  /** Only remembered: nothing opens until a photo is taken. */
  const onBarcode = ({ type, data, bounds }: BarcodeScanningResult) => {
    const code = normalizeScannedCode(type, data);
    if (!code || code === without.current) return;
    const now = Date.now();
    const area = bounds?.origin && bounds.size ? { ...bounds.origin, ...bounds.size } : null;
    seen.current = [...seen.current.filter((s) => s.at >= now - 5 * SEEN_MS), { code, at: now, bounds: area }];
  };

  /** Takes a photo and reads it. `photo` is empty when no text could be read. */
  const capture = async () => {
    let read = { text: '', photo: '' };
    let code: string | null = null;
    const since = Date.now() - SEEN_MS;
    try {
      const taken = await cameraRef.current!.takePictureAsync({ shutterSound: false });
      // Now, not after reading the text: the phone may point elsewhere by then.
      code = codeInFrame(seen.current, frame.current, since);
      if (canReadText) read = await readPhoto(taken.uri, cropToFrame(taken, view.current, frame.current));
      else removeFile(taken.uri);
    } catch {
      // The text wasn't read. A barcode may still be known; otherwise, same message as a photo of nothing useful.
    }
    return { ...read, content: photoContent(read.text, code) };
  };

  const openLabel = (text: string, photo: string) => {
    const id = String(Date.now());
    // The photo goes first: photos without a history entry are deleted.
    saveLabelPhoto(id, photo);
    record({ kind: 'label', id, text });
    router.back();
    router.push(labelHref(id));
  };

  /** Reads a photo chosen in the album, whole: it has no aiming frame. */
  const readAlbumPhoto = async (picked: string) => {
    let read = { text: '', photo: '' };
    let code: string | null = null;
    try {
      const photo = await preparePhoto(picked);
      // One reader failing must not hide what the other finds.
      const codes = await readBarcodes(photo).catch(() => []);
      code = singleCode(codes.filter((c) => c !== without.current));
      read = await readPhoto(photo, null);
    } catch {
      // As in `capture`.
    }
    return { ...read, content: photoContent(read.text, code) };
  };

  type Read = Awaited<ReturnType<typeof capture>>;

  /** Opens what a photo shows. False when it shows nothing useful. */
  const open = ({ text, photo, content }: Read): boolean => {
    if (photo && (closed.current || content.kind !== 'label')) removeFile(photo);
    // Closed while reading: don't open a page over another screen.
    if (closed.current) return true;
    if (content.kind === 'label') openLabel(text, photo);
    else if (content.kind === 'product') setResult({ status: 'product', code: content.code });
    return content.kind !== 'none';
  };

  const takePhoto = async () => {
    if (camera.status === 'reading' || !cameraRef.current) return;
    haptic.tap();
    setCamera({ status: 'reading' });
    if (!open(await capture())) setCamera({ status: 'error' });
  };

  /** Lets the user choose a photo of the album, then reads it. */
  const choosePhoto = async () => {
    if (picking.current || camera.status === 'reading') return;
    haptic.tap();
    picking.current = true;
    try {
      const picked = await pickPhoto();
      if (!picked) return;
      setResult({ status: 'reading-album' });
      if (!open(await readAlbumPhoto(picked))) setResult({ status: 'album-error' });
    } catch {
      // The photo couldn't be loaded, for example from iCloud while offline.
      setResult({ status: 'album-error' });
    } finally {
      picking.current = false;
    }
  };

  const state: ScannerState = result ? result
    : !permission ? { status: 'loading' }
    : !permission.granted ? { status: 'no-permission', canAsk: permission.canAskAgain }
    : camera;

  return {
    state, requestPermission, restart, takePhoto, choosePhoto,
    /** From a product without ingredients: back to the camera, for its list. */
    scanIngredients: (code: string) => { without.current = code; restart(); },
    /** For the camera view. */
    cameraRef, onBarcode,
    onReady: () => setCamera((c) => (c.status === 'starting' ? { status: 'ready' } : c)),
    // Also reported when iOS resets a running camera, which then starts again by itself.
    onFailed: () => setCamera((c) => (c.status === 'starting' ? { status: 'no-camera' } : c)),
    onViewLayout: (r: Rect) => { view.current = r; },
    onFrameLayout: (r: Rect) => { frame.current = r; },
  };
}
