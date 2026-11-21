/**
 * Canvas-based client-side image re-encoder
 * - Strips EXIF metadata by drawing to an HTML5 Canvas
 * - Constrains max dimensions to 1568px
 * - Compresses to webp (fallback jpeg) with max 4 MB target
 */

export async function processImageFile(file: File): Promise<string> {
  const MAX_DIM = 1568;
  const MAX_BYTES = 4 * 1024 * 1024; // 4 MB

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Failed to load image element'));
      img.onload = () => {
        let width = img.width;
        let height = img.height;

        if (width > MAX_DIM || height > MAX_DIM) {
          if (width > height) {
            height = Math.round((height * MAX_DIM) / width);
            width = MAX_DIM;
          } else {
            width = Math.round((width * MAX_DIM) / height);
            height = MAX_DIM;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          return reject(new Error('Could not get canvas context'));
        }

        // Drawing to canvas naturally strips EXIF / geolocation metadata
        ctx.drawImage(img, 0, 0, width, height);

        let quality = 0.85;
        let mimeType = 'image/webp';
        let dataUrl = canvas.toDataURL(mimeType, quality);

        // Fallback to jpeg if webp unsupported
        if (!dataUrl.startsWith('data:image/webp')) {
          mimeType = 'image/jpeg';
          dataUrl = canvas.toDataURL(mimeType, quality);
        }

        // If size is still above 4MB, scale down quality
        while (dataUrl.length * 0.75 > MAX_BYTES && quality > 0.3) {
          quality -= 0.15;
          dataUrl = canvas.toDataURL(mimeType, quality);
        }

        if (dataUrl.length * 0.75 > MAX_BYTES) {
          return reject(new Error('Image exceeds 4 MB even after compression'));
        }

        resolve(dataUrl);
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

