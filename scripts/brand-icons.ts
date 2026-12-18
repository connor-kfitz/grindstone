import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

import { brandBackground, brandPalette, brandSprite } from "../src/lib/brand";
import { pixelArtRgba, pixelArtSvg } from "../src/lib/helpers";

const appDir = path.join(process.cwd(), "src", "app");

function chunk(kind: string, data: Buffer) {
  const body = Buffer.concat([Buffer.from(kind, "ascii"), data]);
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(zlib.crc32(body));
  return Buffer.concat([length, body, crc]);
}

function png(pixels: Uint8Array, size: number) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header.set([8, 6, 0, 0, 0], 8);
  const rows = Buffer.alloc(size * (size * 4 + 1));
  for (let y = 0; y < size; y++) rows.set(pixels.subarray(y * size * 4, (y + 1) * size * 4), y * (size * 4 + 1) + 1);
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", header),
    chunk("IDAT", zlib.deflateSync(rows)),
    chunk("IEND", Buffer.alloc(0))
  ]);
}

function ico(images: { size: number; data: Buffer }[]) {
  const header = Buffer.alloc(6 + images.length * 16);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  let offset = header.length;
  images.forEach(({ size, data }, index) => {
    const entry = 6 + index * 16;
    header.writeUInt8(size % 256, entry);
    header.writeUInt8(size % 256, entry + 1);
    header.writeUInt16LE(1, entry + 4);
    header.writeUInt16LE(32, entry + 6);
    header.writeUInt32LE(data.length, entry + 8);
    header.writeUInt32LE(offset, entry + 12);
    offset += data.length;
  });
  return Buffer.concat([header, ...images.map((image) => image.data)]);
}

const favicon = [16, 32, 48].map((size) => ({ size, data: png(pixelArtRgba(brandSprite, brandPalette, { size, scale: size / 16 }), size) }));

fs.writeFileSync(path.join(appDir, "icon.svg"), pixelArtSvg(brandSprite, brandPalette));
fs.writeFileSync(path.join(appDir, "favicon.ico"), ico(favicon));
fs.writeFileSync(path.join(appDir, "apple-icon.png"), png(pixelArtRgba(brandSprite, brandPalette, { size: 180, scale: 10, background: brandBackground }), 180));
