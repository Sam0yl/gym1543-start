import { del, get, set } from 'idb-keyval';

const key = (taskId: string) => `gym1543:photo:${taskId}`;

/** Сохраняет сжатое фото решения (data URL) в IndexedDB. */
export async function savePhoto(taskId: string, dataUrl: string): Promise<void> {
  try {
    await set(key(taskId), dataUrl);
  } catch {
    // Если IndexedDB недоступна, просто не сохраняем фото — текстовый ответ останется
  }
}

export async function loadPhoto(taskId: string): Promise<string | null> {
  try {
    const v = await get<string>(key(taskId));
    return typeof v === 'string' ? v : null;
  } catch {
    return null;
  }
}

export async function removePhoto(taskId: string): Promise<void> {
  try {
    await del(key(taskId));
  } catch {
    // ignore
  }
}

export async function clearPhotos(taskIds: string[]): Promise<void> {
  await Promise.all(taskIds.map((id) => removePhoto(id)));
}

/** Сжимает выбранное изображение до maxSide по большей стороне и возвращает JPEG data URL. */
export function compressImage(file: File, maxSide = 1280): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Не удалось прочитать файл'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Не удалось открыть изображение'));
      img.onload = () => {
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas недоступен'));
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        try {
          resolve(canvas.toDataURL('image/jpeg', 0.72));
        } catch (e) {
          reject(e instanceof Error ? e : new Error('Ошибка сжатия'));
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
