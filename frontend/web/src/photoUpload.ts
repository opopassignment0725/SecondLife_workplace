import { api } from './api';

export async function uploadPhoto(file: File): Promise<{ imageUrl: string; uploadToken: string }> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type))
    throw new Error('Choose a JPG, PNG or WebP photo.');
  if (!file.size || file.size > 2 * 1024 * 1024)
    throw new Error('Choose a photo up to 2 MB.');
  const content = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Cannot read this photo. Please try another file.'));
    reader.onload = () => resolve(String(reader.result).split(',')[1]);
    reader.readAsDataURL(file);
  });
  return api('/api/photos', { content });
}
