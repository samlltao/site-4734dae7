export class ImageError extends Error {
  constructor(readonly reason: 'unsupported' | 'corrupt') { super(reason); }
}

function fileKind(bytes: Uint8Array) {
  const text = (start: number, length: number) => String.fromCharCode(...bytes.slice(start, start + length));
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'jpeg';
  if (bytes[0] === 137 && text(1, 3) === 'PNG') return 'png';
  if (text(0, 6) === 'GIF87a' || text(0, 6) === 'GIF89a') return 'gif';
  if (text(0, 4) === 'RIFF' && text(8, 4) === 'WEBP') return 'webp';
}

function isAnimated(bytes: Uint8Array, kind: string) {
  if (kind === 'gif') {
    let at = 13 + ((bytes[10] & 0x80) ? 3 * (2 << (bytes[10] & 7)) : 0);
    let frames = 0;
    while (at < bytes.length) {
      const block = bytes[at++];
      if (block === 0x2c) {
        if (++frames > 1) return true;
        const packed = bytes[at + 8];
        at += 9 + ((packed & 0x80) ? 3 * (2 << (packed & 7)) : 0) + 1;
      } else if (block === 0x21) at++;
      else break;
      while (at < bytes.length && bytes[at]) at += bytes[at] + 1;
      at++;
    }
  }
  if (kind === 'webp') return bytes[12] === 86 && bytes[13] === 80 && bytes[14] === 56 && bytes[15] === 88 && Boolean(bytes[20] & 2);
  if (kind === 'png') {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    for (let at = 8; at + 12 <= bytes.length; at += 12 + view.getUint32(at)) {
      const type = view.getUint32(at + 4);
      if (type === 0x6163544c) return true;
      if (type === 0x49444154) break;
    }
  }
  return false;
}

export async function decodeSource(file: File) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const kind = fileKind(bytes);
  if (!kind) {
    const expectedImage = /^image\/(jpeg|png|gif|webp)$/i.test(file.type) || /\.(jpe?g|png|gif|webp)$/i.test(file.name);
    throw new ImageError(expectedImage ? 'corrupt' : 'unsupported');
  }
  const blob = new Blob([bytes], { type: `image/${kind}` });
  let bitmap: ImageBitmap | undefined;
  let url: string | undefined;
  try {
    // ImageBitmap captures the default frame and applies EXIF orientation.
    if (typeof createImageBitmap === 'function') {
      try { bitmap = await createImageBitmap(blob, { imageOrientation: 'from-image' }); }
      catch { /* Safari can decode some formats only through an image element. */ }
    }
    let source: CanvasImageSource;
    let width: number;
    let height: number;
    if (bitmap) {
      source = bitmap;
      ({ width, height } = bitmap);
    } else {
      url = URL.createObjectURL(blob);
      const image = new Image();
      await new Promise<void>((resolve, reject) => {
        image.onload = () => resolve();
        image.onerror = reject;
        image.src = url!;
      });
      source = image;
      width = image.naturalWidth;
      height = image.naturalHeight;
    }
    if (!width || !height) throw new ImageError('corrupt');
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) throw new ImageError('corrupt');
    ctx.drawImage(source, 0, 0);
    const pixels = ctx.getImageData(0, 0, width, height);
    return { width, height, pixels, canvas, animated: isAnimated(bytes, kind) };
  } catch {
    throw new ImageError('corrupt');
  } finally {
    bitmap?.close();
    if (url) URL.revokeObjectURL(url);
  }
}

export type DecodedSource = Awaited<ReturnType<typeof decodeSource>>;
