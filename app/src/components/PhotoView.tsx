import { useEffect, useState } from 'react';
import { loadPhoto } from '../lib/photos';

/** Показывает сохранённое фото решения из IndexedDB (если оно есть). */
export function PhotoView({
  taskId,
  hasPhoto,
  className,
}: {
  taskId: string;
  hasPhoto?: boolean;
  className?: string;
}) {
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    if (!hasPhoto) {
      setSrc(null);
      return;
    }
    loadPhoto(taskId).then((v) => {
      if (alive) setSrc(v);
    });
    return () => {
      alive = false;
    };
  }, [taskId, hasPhoto]);

  if (!hasPhoto || !src) return null;
  return (
    <a
      className={`photo-thumb ${className ?? ''}`}
      href={src}
      target="_blank"
      rel="noreferrer"
      title="Открыть фото решения"
    >
      <img src={src} alt={`Фото решения к задаче ${taskId}`} />
    </a>
  );
}
