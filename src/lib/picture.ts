import { linkIn } from './urls';

/**
 * A picture on its way to the server, made to fit what the server takes: a PNG, JPEG, WebP or GIF
 * of at most 3 MB. (The host refuses a request over 4.5 MB, and the letters a picture is sent as
 * make it a third larger.)
 */
export const MAX_PICTURE_BYTES = 3 * 1024 * 1024;
/** What the file window offers. A phone turns its own format into one of these when asked for them. */
export const PICTURE_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
/** Kept exactly as they are when they fit: the sharp edges of a screenshot, a see-through logo, a moving GIF. */
const KEPT_TYPES = ['image/png', 'image/webp', 'image/gif'];
/** Enough to read the small print in a photo of a page. More only takes longer to send and to read. */
const MAX_PIXELS = 6_000_000;
/** Past this a browser tab can run out of memory opening it. */
const MAX_FILE_BYTES = 60 * 1024 * 1024;

export interface Picture {
  blob: Blob;
  /** An address for the picture in this tab. Whoever holds the picture lets it go with `URL.revokeObjectURL`. */
  url: string;
  /** It was a GIF too large to send, and only its first frame is kept. */
  stilled: boolean;
}

/** The size to draw a picture at: its own, or smaller by the same amount both ways until it is within `most` pixels. */
export function within(width: number, height: number, most = MAX_PIXELS) {
  const scale = Math.min(1, Math.sqrt(most / (width * height)));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

/** The first picture among the files that were chosen, dropped or pasted. */
export const pictureIn = (files?: FileList | File[] | null): File | null => Array.from(files ?? []).find((file) => file.type.startsWith('image/')) ?? null;

/** The picture in what was pasted. Words copied from a document bring a picture of themselves along, and there the words are what is meant. */
export function pastedPicture(pasted: DataTransfer | null): File | null {
  const file = pictureIn(pasted?.files);
  const words = pasted?.getData('text/plain').trim();
  // A copied file brings its own name, and a picture copied from a page can bring its address
  return file && (!words || words === file.name || linkIn(words)) ? file : null;
}

/** Opens a picture file and makes it ready to send. Rejects, with words for the person, when this browser cannot open it. */
export async function preparePicture(file: File): Promise<Picture> {
  if (file.size > MAX_FILE_BYTES) throw new Error('That file is too large. Choose one under 60 MB.');
  const source = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = source;
    // Opened even when it is sent as it is: a broken file is found here, not after it has been sent
    await image.decode().catch(() => { throw new Error('This picture could not be opened. Try a PNG, JPEG, WebP or GIF.'); });
    const kept = KEPT_TYPES.includes(file.type) && file.size <= MAX_PICTURE_BYTES;
    // A JPEG is always drawn again. A phone writes where it was taken into it, and the picture gets a public address
    const blob = kept ? file : await redraw(image);
    return { blob, url: URL.createObjectURL(blob), stilled: !kept && file.type === 'image/gif' };
  } finally {
    URL.revokeObjectURL(source);
  }
}

async function redraw(image: HTMLImageElement): Promise<Blob> {
  // A drawing (SVG) can come without a size of its own
  const [width, height] = [image.naturalWidth || 1024, image.naturalHeight || 1024];
  for (let pixels = MAX_PIXELS; pixels > 200_000; pixels /= 2) {
    const size = within(width, height, pixels);
    const canvas = document.createElement('canvas');
    canvas.width = size.width;
    canvas.height = size.height;
    const ink = canvas.getContext('2d');
    if (!ink) break;
    // A JPEG has no see-through parts: what was see-through is white, not black
    ink.fillStyle = '#fff';
    ink.fillRect(0, 0, size.width, size.height);
    ink.imageSmoothingQuality = 'high';
    ink.drawImage(image, 0, 0, size.width, size.height);
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/jpeg', 0.88));
    if (blob && blob.size <= MAX_PICTURE_BYTES) return blob;
  }
  throw new Error('This picture could not be made small enough to send. Try another one.');
}

/** The picture as the letters the server reads it from. */
export const asBase64 = (blob: Blob) =>
  new Promise<string>((done, fail) => {
    const reader = new FileReader();
    reader.onload = () => done(String(reader.result).split('base64,')[1] ?? '');
    reader.onerror = () => fail(new Error('This picture could not be read. Choose it again.'));
    reader.readAsDataURL(blob);
  });
