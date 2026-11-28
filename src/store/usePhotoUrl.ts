import { useEffect, useState } from 'react';
import { getPhoto } from './db';

export function usePhotoUrl(photoId?: string) {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    setUrl(undefined);
    if (!photoId) return;
    let live = true;
    let objectUrl: string | undefined;
    getPhoto(photoId).then((blob) => {
      if (!blob || !live) return;
      objectUrl = URL.createObjectURL(blob);
      setUrl(objectUrl);
    });
    return () => {
      live = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [photoId]);
  return url;
}
