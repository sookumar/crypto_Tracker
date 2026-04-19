import { useEffect, useMemo, useState } from "react";
import { SectionPage } from "../components/SectionPage";
import {
  fetchBackendWatchlist,
  saveBackendWatchlist,
} from "../lib/api/backendClient";
import {
  fetchCoinChart,
  fetchMarkets,
  type ChartPoint,
  type MarketCoin,
} from "../lib/api/coingeckoClient";
import { useAuth } from "../context/AuthContext";
import {
  loadWatchlist,
  saveWatchlist,
  toggleWatchlistCoin,
} from "../features/watchlist/watchlistStore";

function formatCompactCurrency(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    notation: "compact",
    maximumFractionDigits: 2,
  }).format(value);
}

function formatCurrency(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: value < 1 ? 4 : 2,
  }).format(value);
}

function buildChartPath(
  points: ChartPoint[],
  width: number,
  height: number,
): string {
  if (points.length === 0) {
    return "";
  }

  const prices = points.map((point) => point.price);
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  const range = Math.max(max - min, 1e-9);

  return points
    .map((point, index) => {
      const x =
        points.length === 1 ? width / 2 : (index / (points.length - 1)) * width;
      const y = height - ((point.price - min) / range) * height;
      return `${index === 0 ? "M" : "L"}${x.toFixed(2)} ${y.toFixed(2)}`;
    })
    .join(" ");
}

export function DashboardPage() {
  const { user } = useAuth();
  const [coins, setCoins] = useState<MarketCoin[]>([]);
  const [marketLoading, setMarketLoading] = useState(true);
  const [marketError, setMarketError] = useState<string | null>(null);
  const [watchlist, setWatchlist] = useState<Set<string>>(new Set());
  const [selectedCoinId, setSelectedCoinId] = useState("");
  const [chartDays, setChartDays] = useState<1 | 7>(7);
  const [chartPoints, setChartPoints] = useState<ChartPoint[]>([]);
  const [chartLoading, setChartLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [performanceFilter, setPerformanceFilter] = useState<
    "all" | "gainers" | "losers"
  >("all");
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    let active = true;

    const loadMarket = async () => {
      try {
        setMarketLoading(true);
        const data = await fetchMarkets("usd", 1, 20);
        if (!active) {
          return;
        }

        setCoins(data);
        setMarketError(null);
      } catch (error) {
        if (!active) {
          return;
        }

        const message =
          error instanceof Error
            ? error.message
            : "Failed to fetch market data.";
        setMarketError(message);
      } finally {
        if (active) {
          setMarketLoading(false);
        }
      }
    };

    void loadMarket();
    const timerId = window.setInterval(() => {
      void loadMarket();
    }, 60000);

    return () => {
      active = false;
      window.clearInterval(timerId);
    };
  }, []);

  useEffect(() => {
    if (coins.length === 0) {
      return;
    }

    if (!selectedCoinId || !coins.some((coin) => coin.id === selectedCoinId)) {
      setSelectedCoinId(coins[0].id);
    }
  }, [coins, selectedCoinId]);

  useEffect(() => {
    let active = true;

    const loadWatchlistState = async () => {
      try {
        const fromBackend = await fetchBackendWatchlist();
        if (!active) {
          return;
        }

        const next = new Set(fromBackend);
        setWatchlist(next);
        saveWatchlist(next);
      } catch {
        if (!active) {
          return;
        }

        setWatchlist(loadWatchlist());
      }
    };

    void loadWatchlistState();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedCoinId) {
      return;
    }

    let active = true;

    const loadChart = async () => {
      try {
        setChartLoading(true);
        const points = await fetchCoinChart(selectedCoinId, chartDays, "usd");
        if (!active) {
          return;
        }

        setChartPoints(points);
      } catch {
        if (active) {
          setChartPoints([]);
        }
      } finally {
        if (active) {
          setChartLoading(false);
        }
      }
    };

    void loadChart();

    return () => {
      active = false;
    };
  }, [chartDays, selectedCoinId]);

  const selectedCoin = useMemo(
    () => coins.find((coin) => coin.id === selectedCoinId) ?? null,
    [coins, selectedCoinId],
  );

  const topMover = useMemo(() => {
    if (coins.length === 0) {
      return null;
    }

    return [...coins].sort(
      (left, right) =>
        right.priceChangePercentage24h - left.priceChangePercentage24h,
    )[0];
  }, [coins]);

  const totalMarketCap = useMemo(
    () => coins.reduce((sum, coin) => sum + coin.marketCap, 0),
    [coins],
  );

  const chartPath = useMemo(
    () => buildChartPath(chartPoints, 680, 220),
    [chartPoints],
  );

  const filteredCoins = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();

    return coins.filter((coin) => {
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
  }, [coins, performanceFilter, searchTerm]);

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

  const toggleWatchlist = (coinId: string) => {
    setWatchlist((current) => {
      const next = toggleWatchlistCoin(current, coinId);
      saveWatchlist(next);
      void saveBackendWatchlist(Array.from(next));
      return next;
    });
  };

  return (
    <SectionPage
      title={`Welcome back, ${user?.name ?? "Guest"}`}
      description="Live market dashboard with backend-powered watchlist sync, quick actions, and real-time pricing snapshots."
    >
      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-3xl border border-slate-800/70 bg-slate-950/70 p-5">
          <p className="text-xs uppercase tracking-[0.22em] text-slate-500">
            Top Mover 24H
          </p>
          <p className="mt-3 text-2xl font-semibold text-white">
            {topMover
              ? `${topMover.name} (${topMover.symbol.toUpperCase()})`
              : "Loading..."}
          </p>
          <p className="mt-2 text-sm text-emerald-300">
            {topMover
              ? `${topMover.priceChangePercentage24h.toFixed(2)}%`
              : "Waiting for market data."}
          </p>
        </div>
        <div className="rounded-3xl border border-slate-800/70 bg-slate-950/70 p-5">
          <p className="text-xs uppercase tracking-[0.22em] text-slate-500">
            Market Cap Snapshot
          </p>
          <p className="mt-3 text-2xl font-semibold text-white">
            {formatCompactCurrency(totalMarketCap)}
          </p>
          <p className="mt-2 text-sm text-slate-400">
            Combined market cap from the loaded top 20 assets.
          </p>
        </div>
        <div className="rounded-3xl border border-slate-800/70 bg-slate-950/70 p-5">
          <p className="text-xs uppercase tracking-[0.22em] text-slate-500">
            Watchlist
          </p>
          <p className="mt-3 text-2xl font-semibold text-white">
            {watchlist.size} Coin(s)
          </p>
          <p className="mt-2 text-sm text-slate-400">
            Synced with backend and mirrored in local storage.
          </p>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <div className="rounded-3xl border border-slate-800/70 bg-slate-950/70 p-4 shadow-[0_20px_60px_rgba(2,6,23,0.35)]">
          <div className="mb-3 flex items-center justify-between px-1">
            <h2 className="text-lg font-semibold text-white">Live Market</h2>
            <p className="text-xs uppercase tracking-[0.2em] text-slate-500">
              Top 20 Assets
            </p>
          </div>

          <div className="mb-3 grid gap-3 rounded-2xl border border-slate-800/70 bg-slate-900/45 p-3 md:grid-cols-[1fr_auto_auto]">
            <input
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Search by coin name or symbol"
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

          {marketLoading && (
            <div className="rounded-2xl border border-slate-800/80 bg-slate-900/40 p-5 text-sm text-slate-400">
              Loading live market feed...
            </div>
          )}

          {marketError && !marketLoading && (
            <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-5 text-sm text-rose-100">
              {marketError}
            </div>
          )}

          {!marketLoading && !marketError && (
            <div className="max-h-[470px] overflow-auto rounded-2xl border border-slate-800/70">
              <table className="w-full min-w-[640px] border-collapse text-left text-sm">
                <thead className="sticky top-0 bg-slate-950/95 text-xs uppercase tracking-[0.16em] text-slate-400">
                  <tr>
                    <th className="px-3 py-3 font-medium">Asset</th>
                    <th className="px-3 py-3 font-medium">Price</th>
                    <th className="px-3 py-3 font-medium">24H</th>
                    <th className="px-3 py-3 font-medium">Market Cap</th>
                    <th className="px-3 py-3 font-medium">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedCoins.map((coin) => {
                    const active = coin.id === selectedCoinId;
                    const positive = coin.priceChangePercentage24h >= 0;
                    const inWatchlist = watchlist.has(coin.id);

                    return (
                      <tr
                        key={coin.id}
                        className={[
                          "cursor-pointer border-t border-slate-800/70 transition-colors",
                          active ? "bg-cyan-500/10" : "hover:bg-slate-900/60",
                        ].join(" ")}
                        onClick={() => setSelectedCoinId(coin.id)}
                      >
                        <td className="px-3 py-3">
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
                        <td className="px-3 py-3 text-slate-200">
                          {formatCurrency(coin.currentPrice)}
                        </td>
                        <td
                          className={[
                            "px-3 py-3 font-medium",
                            positive ? "text-emerald-300" : "text-rose-300",
                          ].join(" ")}
                        >
                          {positive ? "+" : ""}
                          {coin.priceChangePercentage24h.toFixed(2)}%
                        </td>
                        <td className="px-3 py-3 text-slate-300">
                          {formatCompactCurrency(coin.marketCap)}
                        </td>
                        <td className="px-3 py-3">
                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation();
                              toggleWatchlist(coin.id);
                            }}
                            className={[
                              "rounded-xl border px-3 py-1.5 text-xs font-semibold transition",
                              inWatchlist
                                ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-200"
                                : "border-slate-700 bg-slate-900/60 text-slate-300 hover:border-cyan-400/40",
                            ].join(" ")}
                          >
                            {inWatchlist ? "Watching" : "Add"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {!marketLoading && !marketError && filteredCoins.length === 0 && (
            <p className="mt-3 rounded-2xl border border-slate-800/70 bg-slate-900/45 p-4 text-sm text-slate-400">
              No coins matched your search/filter criteria.
            </p>
          )}

          {!marketLoading && !marketError && filteredCoins.length > 0 && (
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
        </div>

        <div className="rounded-3xl border border-slate-800/70 bg-slate-950/70 p-5 shadow-[0_20px_60px_rgba(2,6,23,0.35)]">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-white">Price Trend</h2>
              <p className="mt-1 text-sm text-slate-400">
                {selectedCoin
                  ? `${selectedCoin.name} (${selectedCoin.symbol.toUpperCase()})`
                  : "Select a coin"}
              </p>
            </div>
            <div className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/70 p-1">
              <button
                type="button"
                onClick={() => setChartDays(1)}
                className={[
                  "rounded-lg px-3 py-1.5 text-xs font-medium transition",
                  chartDays === 1
                    ? "bg-cyan-500 text-white"
                    : "text-slate-300 hover:bg-slate-800",
                ].join(" ")}
              >
                24H
              </button>
              <button
                type="button"
                onClick={() => setChartDays(7)}
                className={[
                  "rounded-lg px-3 py-1.5 text-xs font-medium transition",
                  chartDays === 7
                    ? "bg-cyan-500 text-white"
                    : "text-slate-300 hover:bg-slate-800",
                ].join(" ")}
              >
                7D
              </button>
            </div>
          </div>

          {chartLoading && (
            <p className="text-sm text-slate-400">Loading chart...</p>
          )}

          {!chartLoading && chartPoints.length > 0 && (
            <div className="space-y-3">
              <svg
                viewBox="0 0 680 220"
                className="w-full rounded-2xl border border-slate-800/70 bg-slate-900/45 p-2"
              >
                <defs>
                  <linearGradient
                    id="chartLineGradient"
                    x1="0"
                    y1="0"
                    x2="1"
                    y2="0"
                  >
                    <stop offset="0%" stopColor="#22d3ee" />
                    <stop offset="100%" stopColor="#34d399" />
                  </linearGradient>
                </defs>
                <path
                  d={chartPath}
                  fill="none"
                  stroke="url(#chartLineGradient)"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <p className="text-xs text-slate-500">
                {chartDays === 1 ? "Intraday movement" : "Last 7 days"} from
                CoinGecko market chart endpoint.
              </p>
            </div>
          )}

          {!chartLoading && chartPoints.length === 0 && (
            <p className="rounded-2xl border border-slate-800/70 bg-slate-900/45 p-4 text-sm text-slate-400">
              Chart data unavailable for the selected coin.
            </p>
          )}
        </div>
      </div>
    </SectionPage>
  );
}
