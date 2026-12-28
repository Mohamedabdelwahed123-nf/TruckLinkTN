interface Options {
  readonly limit: number;
  readonly windowMs: number;
  readonly maxKeys?: number;
  readonly now?: () => number;
}

interface Entry {
  readonly count: number;
  readonly resetAt: number;
}

const DEFAULT_MAX_KEYS = 10_000;

/** In-memory limiter: enough for one server. Several servers would need a shared store. */
export function createRateLimiter({ limit, windowMs, maxKeys = DEFAULT_MAX_KEYS, now = Date.now }: Options) {
  const entries = new Map<string, Entry>();

  const current = (key: string): Entry | undefined => {
    const entry = entries.get(key);
    if (entry && entry.resetAt > now()) return entry;
    entries.delete(key);
    return undefined;
  };

  return {
    isBlocked: (key: string): boolean => (current(key)?.count ?? 0) >= limit,
    record(key: string): void {
      const entry = current(key);
      const oldest = entries.keys().next();
      if (!entry && entries.size >= maxKeys && !oldest.done) entries.delete(oldest.value);
      entries.set(key, { count: (entry?.count ?? 0) + 1, resetAt: entry?.resetAt ?? now() + windowMs });
    },
    reset: (key: string): void => void entries.delete(key),
  };
}
