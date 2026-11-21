import sharp from 'sharp';
import fs from 'node:fs';

async function generateFavicons() {
  const master = sharp('src/assets/logo.webp');
  
  // Trim transparent edges
  const trimmed = master.trim();
  const trimmedBuffer = await trimmed.toBuffer();
  const meta = await sharp(trimmedBuffer).metadata();
  
  // Make it square with ~12% breathing room
  const maxDim = Math.max(meta.width, meta.height);
  const size = Math.round(maxDim * 1.12);
  const pad = Math.round((size - maxDim) / 2);
  
  const square = sharp(trimmedBuffer).resize(maxDim, maxDim, {
    fit: 'contain',
    background: { r: 0, g: 0, b: 0, alpha: 0 }
  }).extend({
    top: pad,
    bottom: pad,
    left: pad,
    right: pad,
    background: { r: 0, g: 0, b: 0, alpha: 0 }
  });

  const baseBuffer = await square.toBuffer();
  
  // 1. public/favicon.png (64x64)
  await sharp(baseBuffer)
    .resize(64, 64)
    .png()
    .toFile('public/favicon.png');
  console.log('✓ Created public/favicon.png (64x64, transparent)');

  // 2. public/apple-touch-icon.png (180x180)
  await sharp(baseBuffer)
    .resize(180, 180)
    .png()
    .toFile('public/apple-touch-icon.png');
  console.log('✓ Created public/apple-touch-icon.png (180x180, transparent)');

  // 3. public/favicon-192.png
  await sharp(baseBuffer)
    .resize(192, 192)
    .png()
    .toFile('public/favicon-192.png');
  console.log('✓ Created public/favicon-192.png (192x192, transparent)');

  // 4. public/favicon.ico (32x32)
  await sharp(baseBuffer)
    .resize(32, 32)
    .png()
    .toFile('public/favicon.ico');
  console.log('✓ Created public/favicon.ico (32x32, transparent)');

  // 5. public/favicon.svg (embedded brand logo with 0 background)
  const png128 = await sharp(baseBuffer).resize(128, 128).png().toBuffer();
  const b64 = png128.toString('base64');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="128" height="128">
  <image href="data:image/png;base64,${b64}" width="128" height="128" />
</svg>
`;
  fs.writeFileSync('public/favicon.svg', svg, 'utf8');
  console.log('✓ Created public/favicon.svg (transparent brand logo, zero background)');
}

generateFavicons().catch((err) => {
  console.error(err);
  process.exit(1);
});
