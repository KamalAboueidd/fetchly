import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';

export async function ensureTransparentHero(): Promise<string> {
  const inputCandidates = [
    'C:/Users/Lenovo/.gemini/antigravity/brain/4731e7b2-eeba-437d-a316-df8e709a95ec/.user_uploaded/media_1795388082935_6037914b.png',
    path.resolve(process.cwd(), 'src/assets/hero-3d-stack.png'),
    path.resolve(process.cwd(), 'src/assets/hero-3d-stack.webp'),
    'C:/Users/Lenovo/.gemini/antigravity/brain/4731e7b2-eeba-437d-a316-df8e709a95ec/.user_uploaded/media_1795385341714_1489e362.webp',
  ];

  const inputPath = inputCandidates.find((p) => fs.existsSync(p));
  if (!inputPath) {
    return '/images/stack.webp';
  }

  const outputPath = path.resolve(process.cwd(), 'public/images/stack-transparent.webp');
  const outputFallback = path.resolve(process.cwd(), 'public/images/stack.webp');
  const assetOutPath = path.resolve(process.cwd(), 'src/assets/stack-transparent.webp');
  const assetHeroPath = path.resolve(process.cwd(), 'src/assets/hero-3d-stack.webp');

  try {
    const image = sharp(inputPath);
    const metadata = await image.metadata();
    const width = metadata.width || 0;
    const height = metadata.height || 0;
    if (!width || !height) return '/images/stack.webp';

    // If input is PNG with alpha or clean image, convert directly with sharp
    if (inputPath.endsWith('.png') || metadata.hasAlpha) {
      const { data, info } = await image.ensureAlpha().raw().toBuffer({ resolveWithObject: true });
      
      // Check if corners are already transparent (clean alpha channel)
      const topLeftAlpha = data[3];
      const topRightAlpha = data[(width - 1) * 4 + 3];
      const isAlreadyTransparent = topLeftAlpha === 0 && topRightAlpha === 0;

      if (isAlreadyTransparent) {
        // High quality webp conversion directly from the clean PNG
        const cleanWebp = sharp(inputPath).webp({ quality: 95, effort: 6 });
        
        fs.mkdirSync(path.dirname(outputPath), { recursive: true });
        fs.mkdirSync(path.dirname(assetOutPath), { recursive: true });

        await cleanWebp.toFile(outputPath);
        fs.copyFileSync(outputPath, outputFallback);
        fs.copyFileSync(outputPath, assetOutPath);
        fs.copyFileSync(outputPath, assetHeroPath);

        // Also copy clean PNG to public/images for direct reference
        const pngPublic = path.resolve(process.cwd(), 'public/images/stack.png');
        const pngAsset = path.resolve(process.cwd(), 'src/assets/hero-3d-stack.png');
        try {
          fs.copyFileSync(inputPath, pngPublic);
          fs.copyFileSync(inputPath, pngAsset);
        } catch {}

        return '/images/stack-transparent.webp';
      }
    }

    // Fallback: BFS checkerboard removal for images with baked-in checkerboards
    const { data } = await image.ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const visited = new Uint8Array(width * height);
    const queue: number[] = [];

    for (let x = 0; x < width; x++) {
      queue.push(x, 0);
      visited[0 * width + x] = 1;
      queue.push(x, height - 1);
      visited[(height - 1) * width + x] = 1;
    }
    for (let y = 0; y < height; y++) {
      queue.push(0, y);
      visited[y * width + 0] = 1;
      queue.push(width - 1, y);
      visited[y * width + (width - 1)] = 1;
    }

    function isCheckerboard(r: number, g: number, b: number): boolean {
      const diff = Math.max(Math.abs(r - g), Math.abs(g - b), Math.abs(r - b));
      return diff <= 12 && Math.min(r, g, b) >= 95;
    }

    let head = 0;
    while (head < queue.length) {
      const cx = queue[head++];
      const cy = queue[head++];
      const idx = (cy * width + cx) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];

      if (isCheckerboard(r, g, b)) {
        data[idx + 3] = 0;
        const neighbors = [
          [cx + 1, cy],
          [cx - 1, cy],
          [cx, cy + 1],
          [cx, cy - 1],
        ];
        for (const [nx, ny] of neighbors) {
          if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
            const vIdx = ny * width + nx;
            if (visited[vIdx] === 0) {
              visited[vIdx] = 1;
              queue.push(nx, ny);
            }
          }
        }
      }
    }

    const processed = sharp(data, {
      raw: { width, height, channels: 4 },
    }).webp({ quality: 95 });

    fs.mkdirSync(path.dirname(outputPath), { recursive: true });
    fs.mkdirSync(path.dirname(assetOutPath), { recursive: true });

    await processed.toFile(outputPath);
    fs.copyFileSync(outputPath, outputFallback);
    fs.copyFileSync(outputPath, assetOutPath);
    return '/images/stack-transparent.webp';
  } catch (err) {
    console.error('[transparentHero] error:', err);
    return '/images/stack.webp';
  }
}
