import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';

export async function ensureTransparentHero(): Promise<string> {
  const inputCandidates = [
    path.resolve(process.cwd(), 'src/assets/hero-3d-stack.webp'),
    'C:/Users/Lenovo/.gemini/antigravity/brain/4731e7b2-eeba-437d-a316-df8e709a95ec/.user_uploaded/media_1795385341714_1489e362.webp',
    'C:/Users/Lenovo/.gemini/antigravity/brain/4731e7b2-eeba-437d-a316-df8e709a95ec/.user_uploaded/media_1795386608320_1ba02509.webp',
  ];

  const inputPath = inputCandidates.find((p) => fs.existsSync(p));
  if (!inputPath) {
    return '/images/stack.webp';
  }

  const outputPath = path.resolve(process.cwd(), 'public/images/stack-transparent.webp');
  const assetOutPath = path.resolve(process.cwd(), 'src/assets/stack-transparent.webp');

  try {
    const image = sharp(inputPath);
    const metadata = await image.metadata();
    const width = metadata.width || 0;
    const height = metadata.height || 0;
    if (!width || !height) return '/images/stack.webp';

    const { data } = await image.ensureAlpha().raw().toBuffer({ resolveWithObject: true });

    // Breadth-first search from all border pixels
    const visited = new Uint8Array(width * height);
    const queue: number[] = [];

    // Push all 4 border edges into queue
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
      // Checkerboard pixels are neutral gray/white (R approx G approx B) with brightness >= 100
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
        data[idx + 3] = 0; // Make transparent

        // Enqueue 4 neighbors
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

    // Clean edge pixels touching transparent
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const idx = (y * width + x) * 4;
        if (data[idx + 3] > 0) {
          const r = data[idx];
          const g = data[idx + 1];
          const b = data[idx + 2];
          if (isCheckerboard(r, g, b)) {
            const touchesTransparent =
              data[((y - 1) * width + x) * 4 + 3] === 0 ||
              data[((y + 1) * width + x) * 4 + 3] === 0 ||
              data[(y * width + (x - 1)) * 4 + 3] === 0 ||
              data[(y * width + (x + 1)) * 4 + 3] === 0;
            if (touchesTransparent) {
              data[idx + 3] = 0;
            }
          }
        }
      }
    }

    const processed = sharp(data, {
      raw: {
        width,
        height,
        channels: 4,
      },
    }).webp({ quality: 95 });

    fs.mkdirSync(path.dirname(outputPath), { recursive: true });
    fs.mkdirSync(path.dirname(assetOutPath), { recursive: true });

    await processed.toFile(outputPath);
    await processed.toFile(assetOutPath);
    return '/images/stack-transparent.webp';
  } catch (err) {
    console.error('[transparentHero] error removing checkerboard:', err);
    return '/images/stack.webp';
  }
}
