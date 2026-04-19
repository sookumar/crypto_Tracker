const WATCHLIST_KEY = "crypto-tracker-watchlist";

export function loadWatchlist(): Set<string> {
  try {
    const raw = localStorage.getItem(WATCHLIST_KEY);
    if (!raw) {
      return new Set();
    }

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return new Set();
    }

    return new Set(
      parsed.filter((value): value is string => typeof value === "string"),
    );
  } catch {
    return new Set();
  }
}

export function saveWatchlist(next: Set<string>): void {
  localStorage.setItem(WATCHLIST_KEY, JSON.stringify(Array.from(next)));
}

export function toggleWatchlistCoin(
  current: Set<string>,
  coinId: string,
): Set<string> {
  const next = new Set(current);
  if (next.has(coinId)) {
    next.delete(coinId);
  } else {
    next.add(coinId);
  }

  return next;
}
