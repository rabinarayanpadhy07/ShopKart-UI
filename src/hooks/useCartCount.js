import { useCallback, useEffect, useRef, useState } from 'react';
import { getCartCount } from '@/api/cart';
import { apiCache } from '@/api/cache';

export function useCartCount(options = {}) {
  let enabled = false;
  if (typeof options === 'boolean') {
    enabled = options;
  } else if (typeof options === 'string') {
    enabled = Boolean(options && options !== 'Guest');
  } else if (options && typeof options === 'object') {
    if (options.enabled !== undefined) {
      enabled = Boolean(options.enabled);
    } else if (options.username !== undefined) {
      enabled = Boolean(options.username && options.username !== 'Guest');
    }
  }

  const [cartCount, setCartCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const reqIdRef = useRef(0);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const refresh = useCallback(async (opts = {}) => {
    if (!enabled && !opts.force) {
      setCartCount(0);
      setLoading(false);
      return;
    }
    const reqId = ++reqIdRef.current;
    setLoading(true);
    try {
      const count = await getCartCount(opts);
      if (mountedRef.current && reqId === reqIdRef.current) {
        setCartCount(typeof count === 'number' ? count : 0);
      }
    } catch {
      if (mountedRef.current && reqId === reqIdRef.current) {
        setCartCount(0);
      }
    } finally {
      if (mountedRef.current && reqId === reqIdRef.current) {
        setLoading(false);
      }
    }
  }, [enabled]);

  useEffect(() => {
    if (enabled) {
      refresh();
    } else {
      reqIdRef.current += 1;
      setCartCount(0);
      setLoading(false);
    }
  }, [enabled, refresh]);

  useEffect(() => {
    const unsubscribe = apiCache.subscribe((key) => {
      if (key === 'cart' || key === 'cart:count') {
        if (enabled) {
          refresh({ skipCache: true });
        }
      }
    });
    return unsubscribe;
  }, [enabled, refresh]);

  return { cartCount, loading, refresh };
}
