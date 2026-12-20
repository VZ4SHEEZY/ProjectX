import { useEffect, useState } from 'react';

export function useDripMediaSample(mediaUrl?: string | null) {
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [status, setStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');

  useEffect(() => {
    if (!mediaUrl) {
      setImage(null);
      setStatus('idle');
      return undefined;
    }
    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    setStatus('loading');
    img.onload = () => {
      if (!cancelled) {
        setImage(img);
        setStatus('ready');
      }
    };
    img.onerror = () => {
      if (!cancelled) {
        setImage(null);
        setStatus('error');
      }
    };
    img.src = mediaUrl;
    return () => {
      cancelled = true;
      img.onload = null;
      img.onerror = null;
    };
  }, [mediaUrl]);

  return { image, status };
}