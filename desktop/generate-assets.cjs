/**
 * Generates modern dark OLED Windows installer assets (icon.ico,
 * installerSidebar.bmp, installerHeader.bmp) from CineWave's brand assets.
 * Run: node desktop/generate-assets.cjs
 */
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const rootDir = path.resolve(__dirname, '..');
const outDir = path.join(__dirname, 'build');
fs.mkdirSync(outDir, {recursive: true});

const appIconPath = path.join(rootDir, 'assets', 'cinewave-app-icon.png');
const symbolPath = path.join(rootDir, 'assets', 'brand', 'cinewave-symbol-dark.png');
const desktopLogoPath = path.join(rootDir, 'assets', 'brand', 'cinewave-desktop-dark.png');

/** Encode an RGBA raw buffer (width x height x 4) as an uncompressed 24-bit BMP. */
function encodeBmp24(rawRgba, width, height) {
  const rowStride = Math.ceil((width * 3) / 4) * 4;
  const pixelDataSize = rowStride * height;
  const fileSize = 54 + pixelDataSize;
  const buf = Buffer.alloc(fileSize);

  // BITMAPFILEHEADER (14 bytes)
  buf.write('BM', 0, 'ascii');
  buf.writeUInt32LE(fileSize, 2);
  buf.writeUInt32LE(0, 6);
  buf.writeUInt32LE(54, 10);

  // BITMAPINFOHEADER (40 bytes)
  buf.writeUInt32LE(40, 14);
  buf.writeInt32LE(width, 18);
  buf.writeInt32LE(height, 22); // positive = bottom-up
  buf.writeUInt16LE(1, 26); // planes
  buf.writeUInt16LE(24, 28); // bits per pixel
  buf.writeUInt32LE(0, 30); // BI_RGB (uncompressed)
  buf.writeUInt32LE(pixelDataSize, 34);
  buf.writeInt32LE(2835, 38); // ~72 DPI X
  buf.writeInt32LE(2835, 42); // ~72 DPI Y
  buf.writeUInt32LE(0, 46);
  buf.writeUInt32LE(0, 50);

  for (let y = 0; y < height; y++) {
    const srcRow = (height - 1 - y) * width * 4;
    const dstRow = 54 + y * rowStride;
    for (let x = 0; x < width; x++) {
      const si = srcRow + x * 4;
      const di = dstRow + x * 3;
      // BMP stores BGR
      buf[di] = rawRgba[si + 2];
      buf[di + 1] = rawRgba[si + 1];
      buf[di + 2] = rawRgba[si];
    }
  }
  return buf;
}

/** Build a multi-resolution PNG-in-ICO file (crisp alpha transparency). */
async function buildMultiSizeIco(srcPng, outPath) {
  const sizes = [16, 24, 32, 48, 64, 128, 256];
  const pngFrames = [];
  for (const size of sizes) {
    const frame = await sharp(srcPng)
      .resize(size, size, {fit: 'contain', background: {r: 0, g: 0, b: 0, alpha: 0}})
      .png({compressionLevel: 9})
      .toBuffer();
    pngFrames.push({size, data: frame});
  }

  const headerSize = 6;
  const entrySize = 16;
  let offset = headerSize + entrySize * pngFrames.length;
  const header = Buffer.alloc(headerSize);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type 1 = ICO
  header.writeUInt16LE(pngFrames.length, 4);

  const entries = [];
  for (const frame of pngFrames) {
    const entry = Buffer.alloc(entrySize);
    entry.writeUInt8(frame.size >= 256 ? 0 : frame.size, 0);
    entry.writeUInt8(frame.size >= 256 ? 0 : frame.size, 1);
    entry.writeUInt8(0, 2); // color palette
    entry.writeUInt8(0, 3); // reserved
    entry.writeUInt16LE(1, 4); // planes
    entry.writeUInt16LE(32, 6); // bpp
    entry.writeUInt32LE(frame.data.length, 8);
    entry.writeUInt32LE(offset, 12);
    entries.push(entry);
    offset += frame.data.length;
  }

  fs.writeFileSync(outPath, Buffer.concat([header, ...entries, ...pngFrames.map(f => f.data)]));
  console.log(`[assets] Wrote ${path.relative(rootDir, outPath)} (${sizes.join(', ')} px)`);
}

/** Generate 164x314 modern OLED dark NSIS welcome/finish sidebar BMP. */
async function buildSidebarBmp(outPath) {
  const width = 164;
  const height = 314;

  const bgSvg = Buffer.from(`
<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#14151B"/>
      <stop offset="45%" stop-color="#090A0E"/>
      <stop offset="100%" stop-color="#040406"/>
    </linearGradient>
    <radialGradient id="glow" cx="50%" cy="32%" r="60%">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.14"/>
      <stop offset="55%" stop-color="#FFFFFF" stop-opacity="0.03"/>
      <stop offset="100%" stop-color="#000000" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="line" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.05"/>
      <stop offset="50%" stop-color="#FFFFFF" stop-opacity="0.2"/>
      <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0.04"/>
    </linearGradient>
  </defs>
  <rect width="${width}" height="${height}" fill="url(#bg)"/>
  <rect width="${width}" height="${height}" fill="url(#glow)"/>
  <rect x="${width - 1}" y="0" width="1" height="${height}" fill="url(#line)"/>
  <rect x="26" y="210" width="112" height="1" fill="#FFFFFF" fill-opacity="0.12"/>
  <text x="82" y="182" text-anchor="middle" fill="#FFFFFF" font-family="Segoe UI, Arial, sans-serif" font-size="20" font-weight="700" letter-spacing="0.5">CineWave</text>
  <text x="82" y="199" text-anchor="middle" fill="#9CA3AF" font-family="Segoe UI, Arial, sans-serif" font-size="9" letter-spacing="1.4">CINEMA, REIMAGINED</text>
  <text x="82" y="232" text-anchor="middle" fill="#6B7280" font-family="Segoe UI, Arial, sans-serif" font-size="8.5" letter-spacing="1.1">DEVELOPED BY</text>
  <text x="82" y="249" text-anchor="middle" fill="#F3F4F6" font-family="Segoe UI, Arial, sans-serif" font-size="11.5" font-weight="600" letter-spacing="0.4">Uvesh Malik</text>
  <rect x="44" y="278" width="76" height="20" rx="10" fill="#FFFFFF" fill-opacity="0.07" stroke="#FFFFFF" stroke-opacity="0.16" stroke-width="1"/>
  <text x="82" y="291" text-anchor="middle" fill="#D1D5DB" font-family="Segoe UI, Arial, sans-serif" font-size="8.5" letter-spacing="0.8">WINDOWS x64</text>
</svg>`);

  const logoBuf = await sharp(symbolPath)
    .resize(90, 90, {fit: 'contain', background: {r: 0, g: 0, b: 0, alpha: 0}})
    .toBuffer();

  const {data} = await sharp(bgSvg)
    .composite([{input: logoBuf, top: 68, left: 37}])
    .ensureAlpha()
    .raw()
    .toBuffer({resolveWithObject: true});

  fs.writeFileSync(outPath, encodeBmp24(data, width, height));
  console.log(`[assets] Wrote ${path.relative(rootDir, outPath)} (${width}x${height} 24-bit BMP)`);
}

/** Generate 150x57 modern OLED dark NSIS header BMP. */
async function buildHeaderBmp(outPath) {
  const width = 150;
  const height = 57;

  const bgSvg = Buffer.from(`
<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="hbg" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#050507"/>
      <stop offset="100%" stop-color="#14161D"/>
    </linearGradient>
  </defs>
  <rect width="${width}" height="${height}" fill="url(#hbg)"/>
  <rect x="0" y="${height - 1}" width="${width}" height="1" fill="#FFFFFF" fill-opacity="0.12"/>
</svg>`);

  const wordmark = await sharp(desktopLogoPath)
    .resize(126, 36, {fit: 'contain', background: {r: 0, g: 0, b: 0, alpha: 0}})
    .toBuffer();

  const {data} = await sharp(bgSvg)
    .composite([{input: wordmark, top: 11, left: 12}])
    .ensureAlpha()
    .raw()
    .toBuffer({resolveWithObject: true});

  fs.writeFileSync(outPath, encodeBmp24(data, width, height));
  console.log(`[assets] Wrote ${path.relative(rootDir, outPath)} (${width}x${height} 24-bit BMP)`);
}

(async () => {
  await buildMultiSizeIco(appIconPath, path.join(outDir, 'icon.ico'));
  await buildSidebarBmp(path.join(outDir, 'installerSidebar.bmp'));
  await buildHeaderBmp(path.join(outDir, 'installerHeader.bmp'));
})().catch(err => {
  console.error('[assets] Failed:', err);
  process.exit(1);
});
