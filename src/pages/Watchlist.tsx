import { useEffect, useMemo, useState } from "react";
import { SectionPage } from "../components/SectionPage";
import {
  fetchBackendWatchlist,
  saveBackendWatchlist,
} from "../lib/api/backendClient";
import { fetchMarkets, type MarketCoin } from "../lib/api/coingeckoClient";
import {
  loadWatchlist,
  saveWatchlist,
  toggleWatchlistCoin,
} from "../features/watchlist/watchlistStore";

function formatCurrency(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: value < 1 ? 4 : 2,
  }).format(value);
}

export function WatchlistPage() {
  const [coins, setCoins] = useState<MarketCoin[]>([]);
  const [watchlist, setWatchlist] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [performanceFilter, setPerformanceFilter] = useState<
    "all" | "gainers" | "losers"
  >("all");
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    let active = true;

    const load = async () => {
      try {
        setLoading(true);
        const [market, backendWatchlist] = await Promise.all([
          fetchMarkets("usd", 1, 80),
          fetchBackendWatchlist().catch(() => null),
        ]);

        if (!active) {
          return;
        }

        setCoins(market);

        if (backendWatchlist) {
          const next = new Set(backendWatchlist);
          setWatchlist(next);
          saveWatchlist(next);
        } else {
          setWatchlist(loadWatchlist());
        }

        setError(null);
      } catch (loadError) {
        if (!active) {
          return;
        }

        const message =
          loadError instanceof Error
            ? loadError.message
            : "Failed to load watchlist.";
        setError(message);
        setWatchlist(loadWatchlist());
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void load();

    return () => {
      active = false;
    };
  }, []);

  const watchlistCoins = useMemo(
    () => coins.filter((coin) => watchlist.has(coin.id)),
    [coins, watchlist],
  );

  const filteredCoins = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();

    return watchlistCoins.filter((coin) => {
      const matchesSearch =
        term.length === 0 ||
        coin.name.toLowerCase().includes(term) ||
        coin.symbol.toLowerCase().includes(term);

      const matchesPerformance =
        performanceFilter === "all" ||
        (performanceFilter === "gainers" &&
          coin.priceChangePercentage24h >= 0) ||
        (performanceFilter === "losers" && coin.priceChangePercentage24h < 0);

      return matchesSearch && matchesPerformance;
    });
  }, [performanceFilter, searchTerm, watchlistCoins]);

  const pageSize = 8;
  const totalPages = Math.max(1, Math.ceil(filteredCoins.length / pageSize));

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, performanceFilter]);

  useEffect(() => {
    setCurrentPage((value) => Math.min(value, totalPages));
  }, [totalPages]);

  const paginatedCoins = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredCoins.slice(start, start + pageSize);
  }, [currentPage, filteredCoins]);

  const toggleCoin = (coinId: string) => {
    setWatchlist((current) => {
      const next = toggleWatchlistCoin(current, coinId);
      saveWatchlist(next);
      void saveBackendWatchlist(Array.from(next));
      return next;
    });
  };

  return (
    <SectionPage
      title="Watchlist"
      description="Tracked assets synced with backend storage, ready for quick monitoring and actions."
    >
      <div className="rounded-3xl border border-slate-800/70 bg-slate-950/70 p-6">
        {loading && (
          <p className="text-sm text-slate-400">Loading watchlist...</p>
        )}

        {!loading && error && (
          <p className="rounded-2xl border border-rose-500/35 bg-rose-500/10 p-4 text-sm text-rose-100">
            {error}
          </p>
        )}

        {!loading && !error && watchlistCoins.length === 0 && (
          <p className="rounded-2xl border border-slate-800 bg-slate-900/50 p-4 text-sm text-slate-400">
            Your watchlist is empty. Add coins from the dashboard market table.
          </p>
        )}

        {!loading && !error && watchlistCoins.length > 0 && (
          <>
            <div className="mb-3 grid gap-3 rounded-2xl border border-slate-800/70 bg-slate-900/45 p-3 md:grid-cols-[1fr_auto_auto]">
              <input
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Search in watchlist"
                className="w-full rounded-xl border border-slate-800 bg-slate-950/80 px-3 py-2 text-sm text-slate-200 outline-none transition focus:border-cyan-400/50"
              />
              <select
                value={performanceFilter}
                onChange={(event) =>
                  setPerformanceFilter(
                    event.target.value as "all" | "gainers" | "losers",
                  )
                }
                className="rounded-xl border border-slate-800 bg-slate-950/80 px-3 py-2 text-sm text-slate-200 outline-none"
              >
                <option value="all">All</option>
                <option value="gainers">Gainers</option>
                <option value="losers">Losers</option>
              </select>
              <p className="self-center text-xs uppercase tracking-[0.16em] text-slate-500">
                {filteredCoins.length} results
              </p>
            </div>

            <div className="overflow-auto rounded-2xl border border-slate-800/70">
              <table className="w-full min-w-[680px] text-left text-sm">
                <thead className="bg-slate-950/95 text-xs uppercase tracking-[0.16em] text-slate-400">
                  <tr>
                    <th className="px-4 py-3 font-medium">Coin</th>
                    <th className="px-4 py-3 font-medium">Price</th>
                    <th className="px-4 py-3 font-medium">24H</th>
                    <th className="px-4 py-3 font-medium">Rank</th>
                    <th className="px-4 py-3 font-medium">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedCoins.map((coin) => {
                    const positive = coin.priceChangePercentage24h >= 0;
                    return (
                      <tr
                        key={coin.id}
                        className="border-t border-slate-800/70 hover:bg-slate-900/55"
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <img
                              src={coin.image}
                              alt={coin.name}
                              className="h-7 w-7 rounded-full"
                              loading="lazy"
                            />
                            <div>
                              <p className="font-semibold text-white">
                                {coin.name}
                              </p>
                              <p className="text-xs uppercase tracking-[0.14em] text-slate-500">
                                {coin.symbol}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-slate-200">
                          {formatCurrency(coin.currentPrice)}
                        </td>
                        <td
                          className={[
                            "px-4 py-3 font-medium",
                            positive ? "text-emerald-300" : "text-rose-300",
                          ].join(" ")}
                        >
                          {positive ? "+" : ""}
                          {coin.priceChangePercentage24h.toFixed(2)}%
                        </td>
                        <td className="px-4 py-3 text-slate-300">
                          #{coin.marketCapRank}
                        </td>
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() => toggleCoin(coin.id)}
                            className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-rose-400/40 hover:bg-rose-500/10 hover:text-rose-100"
                          >
                            Remove
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {filteredCoins.length === 0 && (
              <p className="mt-3 rounded-2xl border border-slate-800/70 bg-slate-900/45 p-4 text-sm text-slate-400">
                No watchlist coins matched your search/filter criteria.
              </p>
            )}

            {filteredCoins.length > 0 && (
              <div className="mt-3 flex items-center justify-between px-1">
                <p className="text-xs uppercase tracking-[0.16em] text-slate-500">
                  Page {currentPage} of {totalPages}
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setCurrentPage((value) => Math.max(1, value - 1))
                    }
                    disabled={currentPage <= 1}
                    className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-200 transition enabled:hover:border-cyan-400/40 enabled:hover:text-cyan-200 disabled:opacity-45"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setCurrentPage((value) => Math.min(totalPages, value + 1))
                    }
                    disabled={currentPage >= totalPages}
                    className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-200 transition enabled:hover:border-cyan-400/40 enabled:hover:text-cyan-200 disabled:opacity-45"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </SectionPage>
  );
}
