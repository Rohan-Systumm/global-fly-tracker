// Hides the marked places inside the saved picture, in a standard PNG text chunk, so the picture
// can be loaded back as a map.

const SIGNATURE = [137, 80, 78, 71, 13, 10, 26, 10];
const KEYWORD = "travel-map\0";
const HEADER_END = 33; // the signature and the IHDR chunk, which must come first

function crc32(bytes: Uint8Array): number {
  let crc = ~0;
  for (const byte of bytes) {
    crc ^= byte;
    for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return ~crc >>> 0;
}

export const isPng = (bytes: Uint8Array) => SIGNATURE.every((b, i) => bytes[i] === b);

/** `text` must be plain ASCII. */
export function embed(png: Uint8Array, text: string): Blob {
  const body = new TextEncoder().encode(`tEXt${KEYWORD}${text}`);
  const chunk = new Uint8Array(body.length + 8);
  const view = new DataView(chunk.buffer);
  view.setUint32(0, body.length - 4);
  chunk.set(body, 4);
  view.setUint32(body.length + 4, crc32(body));
  const parts = [png.slice(0, HEADER_END), chunk, png.slice(HEADER_END)];
  return new Blob(parts, { type: "image/png" });
}

/** The text stored by `embed`, or null if this picture has none. */
export function extract(png: Uint8Array): string | null {
  const view = new DataView(png.buffer, png.byteOffset, png.byteLength);
  const decoder = new TextDecoder();
  for (let at = 8; at + 12 <= png.length; ) {
    const length = view.getUint32(at);
    if (decoder.decode(png.subarray(at + 4, at + 8)) === "tEXt") {
      const text = decoder.decode(png.subarray(at + 8, at + 8 + length));
      if (text.startsWith(KEYWORD)) return text.slice(KEYWORD.length);
    }
    at += length + 12;
  }
  return null;
}
