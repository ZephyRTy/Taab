const MAX_ICON_BYTES = 6 * 1024;

export function isIconWithinBudget(dataUrl: string): boolean {
  return new Blob([dataUrl]).size <= MAX_ICON_BYTES;
}

export async function compressIcon(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement('canvas');
  canvas.width = 96;
  canvas.height = 96;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas is unavailable');
  context.clearRect(0, 0, 96, 96);
  context.drawImage(bitmap, 0, 0, 96, 96);
  const dataUrl = canvas.toDataURL('image/webp', 0.72);
  if (!isIconWithinBudget(dataUrl)) {
    throw new Error('Icon is too large after compression');
  }
  return dataUrl;
}
