import { createContext, useContext, useEffect, useState } from 'react';
import type { ImgHTMLAttributes, ReactNode } from 'react';
import { mediaRepository } from '../repositories/mediaRepository';

import { cloudImageUrl, productImageUrl, type ProductImageSize } from '../repositories/cloudMedia';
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

export default function MediaImage({ id, fallback, defaultSrc, productSize, loadingFallback, ...props }: Omit<ImgHTMLAttributes<HTMLImageElement>, 'src' | 'id'> & {
  id?: string | null; fallback?: ReactNode; defaultSrc?: string; productSize?: ProductImageSize; loadingFallback?: ReactNode;
}) {
  const catalog = useContext(MediaCatalog);
  const local = useMediaUrl(id);
  const [failed, setFailed] = useState<string[]>([]);
  const [loaded, setLoaded] = useState<string>();
  const record = catalog.find((item) => item.id === id);
  const original = cloudImageUrl(record);
  const remote = productSize && record?.purpose === 'product' ? productImageUrl(record, productSize) : original;
  const previewOriginal = productSize === 'preview' && record?.purpose === 'product' ? original : undefined;
  const url = [local?.url, local && remote, local && previewOriginal, defaultSrc]
    .find((source) => source && !failed.includes(source));
  if (!url) return id && !local && loadingFallback ? loadingFallback : fallback;
  const pending = !!loadingFallback && url !== loaded;
  return <>
    <img {...props} key={url} src={url} data-image-pending={pending || undefined}
      onLoad={(event) => { if (loadingFallback) setLoaded(url); props.onLoad?.(event); }}
      onError={(event) => { setFailed((sources) => [...sources, url]); props.onError?.(event); }} />
    {pending && loadingFallback}
  </>;
}
