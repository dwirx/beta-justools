/**
 * Performance Utilities
 * - Debounce & Throttle
 * - Memoization
 * - Prefetching
 * - Intersection Observer hooks
 */

import { useEffect, useRef, useState, useCallback } from 'react';

type IdleCallbackHandle = number;
type IdleCallback = () => void;
type NetworkConnection = EventTarget & {
  effectiveType?: string;
};

// ─────────────────────────────────────────────────────────────────────────────
// DEBOUNCE HOOK
// ─────────────────────────────────────────────────────────────────────────────

export function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(timer);
    };
  }, [value, delay]);

  return debouncedValue;
}

// ─────────────────────────────────────────────────────────────────────────────
// THROTTLE HOOK
// ─────────────────────────────────────────────────────────────────────────────

export function useThrottle<T>(value: T, interval: number): T {
  const [throttledValue, setThrottledValue] = useState<T>(value);
  const lastExecuted = useRef<number | null>(null);
  if (lastExecuted.current === null) lastExecuted.current = Date.now();

  useEffect(() => {
    if (Date.now() >= lastExecuted.current + interval) {
      lastExecuted.current = Date.now();
      setThrottledValue(value);
    } else {
      const timerId = setTimeout(() => {
        lastExecuted.current = Date.now();
        setThrottledValue(value);
      }, interval);

      return () => clearTimeout(timerId);
    }
  }, [value, interval]);

  return throttledValue;
}

// ─────────────────────────────────────────────────────────────────────────────
// INTERSECTION OBSERVER HOOK (Lazy Loading)
// ─────────────────────────────────────────────────────────────────────────────

interface UseInViewOptions {
  threshold?: number;
  rootMargin?: string;
  triggerOnce?: boolean;
}

export function useInView(options: UseInViewOptions = {}) {
  const { threshold = 0, rootMargin = '100px', triggerOnce = true } = options;
  const ref = useRef<HTMLElement | null>(null);
  const [isInView, setIsInView] = useState(false);
  const prevTriggerOnce = useRef(triggerOnce);

  // Adjust state inline during render when triggerOnce prop changes
  if (prevTriggerOnce.current !== triggerOnce) {
    prevTriggerOnce.current = triggerOnce;
    if (triggerOnce) setIsInView(false);
  }

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsInView(true);
          if (triggerOnce) {
            observer.unobserve(element);
          }
        } else if (!triggerOnce) {
          setIsInView(false);
        }
      },
      { threshold, rootMargin }
    );

    observer.observe(element);

    return () => {
      observer.unobserve(element);
    };
  }, [threshold, rootMargin, triggerOnce]);

  return { ref, isInView };
}

// ─────────────────────────────────────────────────────────────────────────────
// PREFETCH HOOK
// ─────────────────────────────────────────────────────────────────────────────

export function usePrefetch(urls: string[]) {
  useEffect(() => {
    // Prefetch after initial render
    const timer = setTimeout(() => {
      urls.forEach((url) => {
        const link = document.createElement('link');
        link.rel = 'prefetch';
        link.href = url;
        document.head.appendChild(link);
      });
    }, 2000); // Delay 2 seconds after mount

    return () => clearTimeout(timer);
  }, [urls]);
}

// ─────────────────────────────────────────────────────────────────────────────
// PRELOAD IMAGE HOOK
// ─────────────────────────────────────────────────────────────────────────────

export function usePreloadImages(imageUrls: string[]) {
  useEffect(() => {
    imageUrls.forEach((url) => {
      const img = new Image();
      img.src = url;
    });
  }, [imageUrls]);
}

// ─────────────────────────────────────────────────────────────────────────────
// IDLE CALLBACK HOOK (Run when browser is idle)
// ─────────────────────────────────────────────────────────────────────────────

export function useIdleCallback(callback: IdleCallback) {
  useEffect(() => {
    if ('requestIdleCallback' in window) {
      const idleWindow = window as Window & {
        requestIdleCallback: (cb: IdleCallback) => IdleCallbackHandle;
        cancelIdleCallback: (id: IdleCallbackHandle) => void;
      };
      const id = idleWindow.requestIdleCallback(callback);
      return () => idleWindow.cancelIdleCallback(id);
    } else {
      // Fallback for Safari
      const id = setTimeout(callback, 1);
      return () => clearTimeout(id);
    }
  }, [callback]);
}

// ─────────────────────────────────────────────────────────────────────────────
// MEDIA QUERY HOOK (Responsive)
// ─────────────────────────────────────────────────────────────────────────────

export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() => {
    if (typeof window !== 'undefined') {
      return window.matchMedia(query).matches;
    }
    return false;
  });

  useEffect(() => {
    const mediaQuery = window.matchMedia(query);
    const handler = (e: MediaQueryListEvent) => setMatches(e.matches);
    
    mediaQuery.addEventListener('change', handler);
    return () => mediaQuery.removeEventListener('change', handler);
  }, [query]);

  return matches;
}

// Preset media queries
export const useIsMobile = () => useMediaQuery('(max-width: 640px)');
export const useIsTablet = () => useMediaQuery('(min-width: 641px) and (max-width: 1024px)');
export const useIsDesktop = () => useMediaQuery('(min-width: 1025px)');

// ─────────────────────────────────────────────────────────────────────────────
// NETWORK STATUS HOOK
// ─────────────────────────────────────────────────────────────────────────────

export function useNetworkStatus() {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [isSlowConnection, setIsSlowConnection] = useState(false);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    const connection = (navigator as Navigator & { connection?: NetworkConnection }).connection;
    const checkSpeed = () => {
      if (!connection) return;

      setIsSlowConnection(
        connection.effectiveType === '2g' || 
        connection.effectiveType === 'slow-2g'
      );
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Check connection speed
    if (connection) {
      checkSpeed();
      connection.addEventListener('change', checkSpeed);
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      connection?.removeEventListener('change', checkSpeed);
    };
  }, []);

  return { isOnline, isSlowConnection };
}

// ─────────────────────────────────────────────────────────────────────────────
// MEASURE PERFORMANCE
// ─────────────────────────────────────────────────────────────────────────────

export function measurePerformance(name: string, fn: () => void) {
  if (import.meta.env.DEV) {
    const start = performance.now();
    fn();
    const end = performance.now();
    console.log(`⏱️ ${name}: ${(end - start).toFixed(2)}ms`);
  } else {
    fn();
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// MEMOIZED CALLBACK WITH DEPS
// ─────────────────────────────────────────────────────────────────────────────

export function useMemoizedCallback<T extends (...args: never[]) => unknown>(
  callback: T,
): T {
  const ref = useRef<T>(callback);

  useEffect(() => {
    ref.current = callback;
  }, [callback]);

  return useCallback(
    ((...args: Parameters<T>) => ref.current(...args)) as T,
    []
  );
}
