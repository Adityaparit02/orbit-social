const MAX_SIDE = 1280;
const MAX_BYTES = 2 * 1024 * 1024; // the limit the API accepts

/**
 * Shrinks a photo in the browser before it is uploaded. A 5 MB phone photo
 * becomes roughly 200 KB, which makes posting fast on mobile data and keeps the
 * database small. Drawing to a canvas also drops hidden data such as GPS location.
 */
export async function compressImage(file) {
  if (!file.type.startsWith('image/')) throw new Error('Choose an image file');

  // A canvas would keep only the first frame of an animated GIF.
  if (file.type === 'image/gif') {
    if (file.size > MAX_BYTES) throw new Error('A GIF can be at most 2 MB');
    return file;
  }

  let bitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error('This image could not be opened. Try a JPG or PNG');
  }
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext('2d');
  context.fillStyle = '#fff'; // JPEG has no transparency
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const blob = await new Promise((resolve) => {
    canvas.toBlob(resolve, 'image/jpeg', 0.82);
  });
  if (!blob) throw new Error('This image could not be processed. Try another one');
  return blob;
}
