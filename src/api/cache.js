/**
 * Lightweight client-side memory cache with Time-To-Live (TTL),
 * bounded LRU eviction, and in-flight request deduplication.
 */

const MAX_CACHE_ENTRIES = 200;

class SimpleCache {
  constructor() {
    this.store = new Map();
    this.inflight = new Map();
    this.listeners = new Set();
  }

  set(key, data, ttlMs = 60000) {
    // Re-insert so Map iteration order tracks recency (LRU)
    if (this.store.has(key)) {
      this.store.delete(key);
    }
    this.store.set(key, { data, expiresAt: Date.now() + ttlMs });

    if (this.store.size > MAX_CACHE_ENTRIES) {
      const now = Date.now();
      for (const [k, entry] of this.store) {
        if (now > entry.expiresAt) this.store.delete(k);
      }
      while (this.store.size > MAX_CACHE_ENTRIES) {
        const oldestKey = this.store.keys().next().value;
        this.store.delete(oldestKey);
      }
    }
  }

  get(key) {
    const entry = this.store.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return null;
    }
    // Refresh recency for LRU
    this.store.delete(key);
    this.store.set(key, entry);
    return entry.data;
  }

  /**
   * Deduplicates concurrent calls for the same key so multiple mounting
   * components share a single in-flight network request.
   */
  dedupe(key, fetcher) {
    const existing = this.inflight.get(key);
    if (existing) return existing;
    const promise = Promise.resolve()
      .then(fetcher)
      .finally(() => {
        if (this.inflight.get(key) === promise) {
          this.inflight.delete(key);
        }
      });
    this.inflight.set(key, promise);
    return promise;
  }

  has(key) {
    return this.get(key) !== null;
  }

  invalidate(keyOrPrefix) {
    for (const key of this.store.keys()) {
      if (key === keyOrPrefix || key.startsWith(keyOrPrefix)) {
        this.store.delete(key);
      }
    }
    this.notifyListeners(keyOrPrefix);
  }

  clear({ silent = false } = {}) {
    this.store.clear();
    this.inflight.clear();
    if (!silent) {
      this.notifyListeners('*');
    }
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  notifyListeners(key) {
    for (const listener of this.listeners) {
      try {
        listener(key);
      } catch (err) {
        console.error('Cache listener error:', err);
      }
    }
  }
}

export const apiCache = new SimpleCache();
