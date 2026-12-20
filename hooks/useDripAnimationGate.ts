import { useEffect, useRef, useState } from 'react';
import { requestOrganicGpuSlot, releaseOrganicGpuSlot } from '../utils/drip/dripGpuBudget';

interface Options {
  contentId: string;
  enabled: boolean;
  rootMargin?: string;
}

export function useDripAnimationGate({ contentId, enabled, rootMargin = '12%' }: Options) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [inView, setInView] = useState(false);
  const [visible, setVisible] = useState(
    typeof document !== 'undefined' ? document.visibilityState === 'visible' : true,
  );
  const [hasSlot, setHasSlot] = useState(false);

  useEffect(() => {
    if (!enabled || !ref.current) return undefined;
    const node = ref.current;
    const obs = new IntersectionObserver(
      entries => {
        const entry = entries[0];
        setInView(entry?.isIntersecting ?? false);
      },
      { root: null, rootMargin, threshold: 0.08 },
    );
    obs.observe(node);
    return () => obs.disconnect();
  }, [enabled, rootMargin, contentId]);

  useEffect(() => {
    const onVis = () => setVisible(document.visibilityState === 'visible');
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  useEffect(() => {
    if (!enabled || !inView || !visible) {
      releaseOrganicGpuSlot(contentId);
      setHasSlot(false);
      return undefined;
    }
    const ok = requestOrganicGpuSlot(contentId);
    setHasSlot(ok);
    const retry = window.setInterval(() => {
      if (requestOrganicGpuSlot(contentId)) {
        setHasSlot(true);
        window.clearInterval(retry);
      }
    }, 400);
    return () => {
      window.clearInterval(retry);
      releaseOrganicGpuSlot(contentId);
    };
  }, [contentId, enabled, inView, visible]);

  const shouldAnimate = enabled && inView && visible && hasSlot;

  return { ref, inView, visible, hasSlot, shouldAnimate };
}