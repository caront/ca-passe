export interface Size { width: number; height: number }
export interface Rect extends Size { x: number; y: number }

/** Kept around the frame, in points: a line touching its edge would be cut in half and misread. */
const MARGIN = 8;

/**
 * The part of a photo that was inside the aiming frame. The preview shows the photo centered and scaled to
 * fill the view, so its edges are hidden. `view` and `frame` are in points, the result in pixels of the photo.
 * Null when it can't be known: nothing measured yet, or a photo taken sideways.
 */
export function cropToFrame(photo: Size, view: Size, frame: Rect): Rect | null {
  if ([photo, view, frame].some((s) => !(s.width > 0 && s.height > 0))) return null;
  if (photo.width > photo.height !== view.width > view.height) return null;
  const scale = Math.max(view.width / photo.width, view.height / photo.height);
  const toPhoto = (point: number, viewSide: number, photoSide: number) =>
    Math.round(Math.min(photoSide, Math.max(0, (point - viewSide / 2) / scale + photoSide / 2)));
  const x = toPhoto(frame.x - MARGIN, view.width, photo.width);
  const y = toPhoto(frame.y - MARGIN, view.height, photo.height);
  const width = toPhoto(frame.x + frame.width + MARGIN, view.width, photo.width) - x;
  const height = toPhoto(frame.y + frame.height + MARGIN, view.height, photo.height) - y;
  return width > 0 && height > 0 ? { x, y, width, height } : null;
}
