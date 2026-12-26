import { useEffect, useRef } from 'react';

/** Calls onReach shortly before the returned ref's element scrolls into view. */
export function useInfiniteScroll(onReach, enabled) {
  const ref = useRef(null);
  useEffect(() => {
    if (!enabled || !ref.current) return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => entry.isIntersecting && onReach(),
      { rootMargin: '600px' },
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [onReach, enabled]);
  return ref;
}
