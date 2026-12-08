import { createContext, useContext, useEffect, useState } from 'react';
import type { ImgHTMLAttributes, ReactNode } from 'react';
import { mediaRepository } from '../repositories/mediaRepository';

import { cloudImageUrl } from '../repositories/cloudMedia';
import type { MediaRecord } from '../types/database';

export const MediaCatalog = createContext<MediaRecord[]>([]);

export function useMediaUrl(id?: string | null) {
  const [loaded, setLoaded] = useState<{ id: string; url?: string }>();
  useEffect(() => {
    if (!id) return;
    let url: string | undefined;
    let cancelled = false;
    void mediaRepository.get(id).then((blob) => {
      if (cancelled) return;
      url = blob ? URL.createObjectURL(blob) : undefined;
      setLoaded({ id, url });
    }).catch(() => { if (!cancelled) setLoaded({ id }); });
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [id]);
  return loaded?.id === id ? loaded : undefined;
}

export default function MediaImage({ id, fallback, defaultSrc, ...props }: Omit<ImgHTMLAttributes<HTMLImageElement>, 'src' | 'id'> & {
  id?: string | null; fallback?: ReactNode; defaultSrc?: string;
}) {
  const catalog = useContext(MediaCatalog);
  const local = useMediaUrl(id);
  const [failedSrc, setFailedSrc] = useState<string>();
  const remote = cloudImageUrl(catalog.find((item) => item.id === id));
  const url = local?.url ?? (local && remote !== failedSrc ? remote : undefined) ?? defaultSrc;
  return url ? <img {...props} src={url} onError={(event) => { if (url === remote) setFailedSrc(remote); props.onError?.(event); }} /> : fallback;
}
