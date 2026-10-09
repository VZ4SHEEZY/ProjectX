import React, { useEffect, useState } from 'react';
import { API_BASE_URL } from '../config';
export function useMediaUrl(source?: string) {
  const [resolved, setResolved] = useState<{ key: string; url: string }>();
  const token = localStorage.getItem('cdToken');
  let managed = false, url = source;
  try {
    const target = new URL(source || '', API_BASE_URL), api = new URL(API_BASE_URL);
    managed = Boolean(source && target.origin === api.origin && /^\/api\/upload\/(assets|video|image|thumbnail)\//.test(target.pathname));
    if (managed) url = target.toString();
  } catch {}
  const key = `${url}|${token || ''}`;
  useEffect(() => {
    if (!managed || !url) { setResolved(url ? { key, url } : undefined); return; }
    const controller = new AbortController(); let objectUrl: string | undefined;
    setResolved(undefined);
    fetch(url, { signal: controller.signal, headers: token ? { Authorization: `Bearer ${token}` } : {} })
      .then(response => { if (!response.ok) throw new Error('Media unavailable'); return response.blob(); })
      .then(blob => { if (!controller.signal.aborted) { objectUrl = URL.createObjectURL(blob); setResolved({ key, url: objectUrl }); } }).catch(() => {});
    return () => { controller.abort(); if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [url, token, managed, key]);
  return managed ? (resolved?.key === key ? resolved.url : undefined) : source;
}
export const SecureImage = ({ src, ...props }: React.ImgHTMLAttributes<HTMLImageElement>) => <img {...props} src={useMediaUrl(src)} />;
export const SecureVideo = ({ src, ...props }: React.VideoHTMLAttributes<HTMLVideoElement>) => <video {...props} src={useMediaUrl(src)} />;
