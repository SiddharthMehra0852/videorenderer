import JSZip from 'jszip';
import { saveAs } from 'file-saver';

/**
 * Packs array of frame Blobs into a ZIP archive with STORE (zero compression).
 * Accepts format extension ('png' | 'webp').
 */
export async function packFramesToZip(blobs, onProgress, filenamePrefix = 'frames', format = 'png') {
  const zip = new JSZip();

  blobs.forEach((blob, i) => {
    const filename = `${filenamePrefix}_${String(i + 1).padStart(5, '0')}.${format}`;
    // STORE mode: preserve raw bytes, no ZIP-level compression overhead
    zip.file(filename, blob, { binary: true, compression: 'STORE' });
  });

  const zipBlob = await zip.generateAsync(
    {
      type: 'blob',
      compression: 'STORE',
    },
    (metadata) => {
      if (onProgress) {
        onProgress(Math.round(metadata.percent));
      }
    }
  );

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  saveAs(zipBlob, `${filenamePrefix}_${timestamp}.zip`);
}
