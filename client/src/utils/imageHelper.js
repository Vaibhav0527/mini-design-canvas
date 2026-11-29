const MAX_STORED_DIMENSION = 960;
const MAX_DISPLAY_SIZE = 320;

/**
 * Reads an uploaded image File, scales down oversized images so MongoDB payloads
 * stay lightweight, and returns { src, width, height } ready for the canvas.
 */
export function readImageFile(file) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('Please select a valid image file (PNG, JPG, WebP, GIF, SVG).'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));

    reader.onload = () => {
      const rawDataUrl = reader.result;
      const img = new window.Image();

      img.onerror = () => reject(new Error('Selected file could not be decoded as an image.'));

      img.onload = () => {
        const naturalW = img.naturalWidth || 300;
        const naturalH = img.naturalHeight || 200;

        // Calculate canvas display dimensions (fit neatly inside 320x320)
        const displayScale = Math.min(1, MAX_DISPLAY_SIZE / Math.max(naturalW, naturalH));
        const width = Math.max(40, Math.round(naturalW * displayScale));
        const height = Math.max(40, Math.round(naturalH * displayScale));

        // Keep SVGs and already-compact images intact; resize oversized photos cleanly
        if (file.type === 'image/svg+xml' || (Math.max(naturalW, naturalH) <= MAX_STORED_DIMENSION && file.size <= 350 * 1024)) {
          resolve({ src: rawDataUrl, width, height });
          return;
        }

        const storeScale = Math.min(1, MAX_STORED_DIMENSION / Math.max(naturalW, naturalH));
        const targetW = Math.max(1, Math.round(naturalW * storeScale));
        const targetH = Math.max(1, Math.round(naturalH * storeScale));

        const offscreen = document.createElement('canvas');
        offscreen.width = targetW;
        offscreen.height = targetH;
        const ctx = offscreen.getContext('2d');
        ctx.drawImage(img, 0, 0, targetW, targetH);

        const mime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        const compressedSrc = offscreen.toDataURL(mime, 0.85);
        resolve({ src: compressedSrc, width, height });
      };

      img.src = rawDataUrl;
    };

    reader.readAsDataURL(file);
  });
}
