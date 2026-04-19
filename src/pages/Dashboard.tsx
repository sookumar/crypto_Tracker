import { useEffect, useMemo, useState } from "react";
import { SectionPage } from "../components/SectionPage";
import { useOutletContext } from "react-router-dom";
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
import type { LayoutOutletContext } from "../components/Layout";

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
  const { searchTerm: headerSearchTerm, theme } =
    useOutletContext<LayoutOutletContext>();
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

  const totalVolume = useMemo(
    () => coins.reduce((sum, coin) => sum + coin.totalVolume, 0),
    [coins],
  );

  const marketDominance = useMemo(() => {
    const btc = coins.find((coin) => coin.symbol.toLowerCase() === "btc");
    return totalMarketCap > 0 && btc
      ? (btc.marketCap / totalMarketCap) * 100
      : 0;
  }, [coins, totalMarketCap]);

  const portfolioValue = useMemo(() => {
    if (watchlist.size === 0 || coins.length === 0) {
      return 0;
    }

    return Array.from(watchlist).reduce((sum, coinId) => {
      const coin = coins.find((entry) => entry.id === coinId);
      return sum + (coin?.currentPrice ?? 0);
    }, 0);
  }, [coins, watchlist]);

  const topGainers = useMemo(
    () =>
      [...coins]
        .sort(
          (left, right) =>
            right.priceChangePercentage24h - left.priceChangePercentage24h,
        )
        .slice(0, 4),
    [coins],
  );

  const topLosers = useMemo(
    () =>
      [...coins]
        .sort(
          (left, right) =>
            left.priceChangePercentage24h - right.priceChangePercentage24h,
        )
        .slice(0, 4),
    [coins],
  );

  const isLight = theme === "light";
  const surfaceCard = isLight
    ? "border border-slate-200 bg-white/95 text-slate-900"
    : "border border-slate-800/70 bg-slate-950/70 text-slate-100";
  const mutedText = isLight ? "text-slate-600" : "text-slate-400";
  const softPanel = isLight
    ? "border border-slate-200 bg-slate-50/90 text-slate-900"
    : "border border-slate-800 bg-slate-900/45 text-slate-100";

  const chartPath = useMemo(
    () => buildChartPath(chartPoints, 680, 220),
    [chartPoints],
  );

  const filteredCoins = useMemo(() => {
    const term = `${searchTerm} ${headerSearchTerm}`.trim().toLowerCase();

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
  }, [coins, headerSearchTerm, performanceFilter, searchTerm]);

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

  const watchlistPreview = useMemo(
    () => coins.filter((coin) => watchlist.has(coin.id)).slice(0, 5),
    [coins, watchlist],
  );

  const marketSentiment =
    topMover && topMover.priceChangePercentage24h >= 0 ? "Bullish" : "Neutral";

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
      description="A balanced dashboard with live market intelligence, charting, and lightweight sidebar stats."
    >
      <div className="grid gap-4 md:grid-cols-3">
        <div
          className={[
            "rounded-3xl p-5 shadow-sm transition hover:-translate-y-0.5",
            surfaceCard,
          ].join(" ")}
        >
          <p
            className={["text-xs uppercase tracking-[0.22em]", mutedText].join(
              " ",
            )}
          >
            Portfolio Summary
          </p>
          <p
            className={
              isLight
                ? "mt-3 text-2xl font-semibold text-slate-900"
                : "mt-3 text-2xl font-semibold text-white"
            }
          >
            {formatCompactCurrency(portfolioValue)}
          </p>
          <p
            className={[
              "mt-2 text-sm",
              topMover && topMover.priceChangePercentage24h >= 0
                ? "text-emerald-500"
                : "text-rose-500",
            ].join(" ")}
          >
            {topMover
              ? `${topMover.priceChangePercentage24h >= 0 ? "+" : ""}${topMover.priceChangePercentage24h.toFixed(2)}% (24h)`
              : "Waiting for market data."}
          </p>
        </div>
        <div
          className={[
            "rounded-3xl p-5 shadow-sm transition hover:-translate-y-0.5",
            surfaceCard,
          ].join(" ")}
        >
          <p
            className={["text-xs uppercase tracking-[0.22em]", mutedText].join(
              " ",
            )}
          >
            Market Cap
          </p>
          <p
            className={
              isLight
                ? "mt-3 text-2xl font-semibold text-slate-900"
                : "mt-3 text-2xl font-semibold text-white"
            }
          >
            {formatCompactCurrency(totalMarketCap)}
          </p>
          <p className={["mt-2 text-sm", mutedText].join(" ")}>
            Combined value from loaded top 20 assets.
          </p>
        </div>
        <div
          className={[
            "rounded-3xl p-5 shadow-sm transition hover:-translate-y-0.5",
            surfaceCard,
          ].join(" ")}
        >
          <p
            className={["text-xs uppercase tracking-[0.22em]", mutedText].join(
              " ",
            )}
          >
            Watchlist
          </p>
          <p
            className={
              isLight
                ? "mt-3 text-2xl font-semibold text-slate-900"
                : "mt-3 text-2xl font-semibold text-white"
            }
          >
            {watchlist.size} Coin(s)
          </p>
          <p className={["mt-2 text-sm", mutedText].join(" ")}>
            Synced with backend and local cache.
          </p>
        </div>
      </div>

      <div className={["rounded-3xl p-4 shadow-sm", surfaceCard].join(" ")}>
        <div className="grid gap-3 md:grid-cols-3">
          <div className={["rounded-2xl p-4", softPanel].join(" ")}>
            <p
              className={[
                "text-xs uppercase tracking-[0.16em]",
                mutedText,
              ].join(" ")}
            >
              Top Gainer
            </p>
            <p
              className={
                isLight
                  ? "mt-2 text-base font-semibold text-slate-900"
                  : "mt-2 text-base font-semibold text-white"
              }
            >
              {topGainers[0]
                ? `${topGainers[0].symbol.toUpperCase()} (${topGainers[0].priceChangePercentage24h.toFixed(2)}%)`
                : "—"}
            </p>
          </div>
          <div className={["rounded-2xl p-4", softPanel].join(" ")}>
            <p
              className={[
                "text-xs uppercase tracking-[0.16em]",
                mutedText,
              ].join(" ")}
            >
              Market Sentiment
            </p>
            <p
              className={
                isLight
                  ? "mt-2 text-base font-semibold text-slate-900"
                  : "mt-2 text-base font-semibold text-white"
              }
            >
              {marketSentiment}
            </p>
          </div>
          <div className={["rounded-2xl p-4", softPanel].join(" ")}>
            <p
              className={[
                "text-xs uppercase tracking-[0.16em]",
                mutedText,
              ].join(" ")}
            >
              24h Volume
            </p>
            <p
              className={
                isLight
                  ? "mt-2 text-base font-semibold text-slate-900"
                  : "mt-2 text-base font-semibold text-white"
              }
            >
              {formatCompactCurrency(totalVolume)}
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <div
            className={[
              "rounded-3xl p-4 shadow-[0_20px_60px_rgba(2,6,23,0.08)]",
              surfaceCard,
            ].join(" ")}
          >
            <div className="mb-3 flex items-center justify-between px-1">
              <h2
                className={
                  isLight
                    ? "text-lg font-semibold text-slate-900"
                    : "text-lg font-semibold text-white"
                }
              >
                Live Market
              </h2>
              <p
                className={[
                  "text-xs uppercase tracking-[0.2em]",
                  mutedText,
                ].join(" ")}
              >
                Top 20 Assets
              </p>
            </div>

            <div
              className={[
                "mb-3 grid gap-3 rounded-2xl p-3 md:grid-cols-[1fr_auto_auto]",
                softPanel,
              ].join(" ")}
            >
              <input
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Search by coin name or symbol"
                className={[
                  "w-full rounded-xl px-3 py-2 text-sm outline-none transition",
                  isLight
                    ? "border border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 focus:border-cyan-400"
                    : "border border-slate-800 bg-slate-950/80 text-slate-200 placeholder:text-slate-500 focus:border-cyan-400/50",
                ].join(" ")}
              />
              <select
                value={performanceFilter}
                onChange={(event) =>
                  setPerformanceFilter(
                    event.target.value as "all" | "gainers" | "losers",
                  )
                }
                className={[
                  "rounded-xl px-3 py-2 text-sm outline-none",
                  isLight
                    ? "border border-slate-200 bg-white text-slate-900"
                    : "border border-slate-800 bg-slate-950/80 text-slate-200",
                ].join(" ")}
              >
                <option value="all">All</option>
                <option value="gainers">Gainers</option>
                <option value="losers">Losers</option>
              </select>
              <p
                className={[
                  "self-center text-xs uppercase tracking-[0.16em]",
                  mutedText,
                ].join(" ")}
              >
                {filteredCoins.length} results
              </p>
            </div>

            {marketLoading && (
              <div
                className={[
                  "rounded-2xl p-5 text-sm",
                  softPanel,
                  mutedText,
                ].join(" ")}
              >
                Loading live market feed...
              </div>
            )}

            {marketError && !marketLoading && (
              <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-5 text-sm text-rose-600">
                {marketError}
              </div>
            )}

            {!marketLoading && !marketError && (
              <>
                <div
                  className={[
                    "max-h-[500px] overflow-auto rounded-2xl",
                    isLight
                      ? "border border-slate-200/80 bg-white"
                      : "border border-slate-800/70 bg-slate-950/45",
                  ].join(" ")}
                >
                  <table className="w-full min-w-[640px] border-collapse text-left text-[13px] md:text-sm">
                    <thead
                      className={[
                        "sticky top-0 z-10 text-xs uppercase tracking-[0.16em]",
                        isLight
                          ? "bg-slate-50 text-slate-500"
                          : "bg-slate-950/95 text-slate-400",
                      ].join(" ")}
                    >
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
                              "cursor-pointer border-t transition-colors",
                              active
                                ? isLight
                                  ? "bg-cyan-50"
                                  : "bg-cyan-500/10"
                                : isLight
                                  ? "hover:bg-slate-50"
                                  : "hover:bg-slate-900/60",
                              isLight
                                ? "border-slate-200/70"
                                : "border-slate-800/70",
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
                                  <p
                                    className={
                                      isLight
                                        ? "font-semibold text-slate-900"
                                        : "font-semibold text-white"
                                    }
                                  >
                                    {coin.name}
                                  </p>
                                  <p className="text-xs uppercase tracking-[0.14em] text-slate-500">
                                    {coin.symbol}
                                  </p>
                                </div>
                              </div>
                            </td>
                            <td
                              className={
                                isLight
                                  ? "px-3 py-3 text-slate-800"
                                  : "px-3 py-3 text-slate-200"
                              }
                            >
                              {formatCurrency(coin.currentPrice)}
                            </td>
                            <td
                              className={[
                                "px-3 py-3 font-medium",
                                positive ? "text-emerald-500" : "text-rose-500",
                              ].join(" ")}
                            >
                              {positive ? "+" : ""}
                              {coin.priceChangePercentage24h.toFixed(2)}%
                            </td>
                            <td
                              className={
                                isLight
                                  ? "px-3 py-3 text-slate-700"
                                  : "px-3 py-3 text-slate-300"
                              }
                            >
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
                                    ? isLight
                                      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                      : "border-emerald-400/40 bg-emerald-500/15 text-emerald-200"
                                    : isLight
                                      ? "border-slate-200 bg-white text-slate-700 hover:border-cyan-400/40"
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

                {filteredCoins.length === 0 && (
                  <p
                    className={[
                      "mt-3 rounded-2xl border p-4 text-sm",
                      softPanel,
                      mutedText,
                    ].join(" ")}
                  >
                    No coins matched your search/filter criteria.
                  </p>
                )}

                {filteredCoins.length > 0 && (
                  <div className="mt-3 flex items-center justify-between px-1">
                    <p
                      className={[
                        "text-xs uppercase tracking-[0.16em]",
                        mutedText,
                      ].join(" ")}
                    >
                      Page {currentPage} of {totalPages}
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setCurrentPage((value) => Math.max(1, value - 1))
                        }
                        disabled={currentPage <= 1}
                        className={[
                          "rounded-lg px-3 py-1.5 text-xs font-semibold transition enabled:hover:border-cyan-400/40 disabled:opacity-45",
                          isLight
                            ? "border border-slate-200 bg-white text-slate-700"
                            : "border border-slate-700 bg-slate-900 text-slate-200",
                        ].join(" ")}
                      >
                        Previous
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setCurrentPage((value) =>
                            Math.min(totalPages, value + 1),
                          )
                        }
                        disabled={currentPage >= totalPages}
                        className={[
                          "rounded-lg px-3 py-1.5 text-xs font-semibold transition enabled:hover:border-cyan-400/40 disabled:opacity-45",
                          isLight
                            ? "border border-slate-200 bg-white text-slate-700"
                            : "border border-slate-700 bg-slate-900 text-slate-200",
                        ].join(" ")}
                      >
                        Next
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          <div
            className={[
              "rounded-3xl p-5 shadow-[0_20px_60px_rgba(2,6,23,0.08)]",
              surfaceCard,
            ].join(" ")}
          >
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h2
                  className={
                    isLight
                      ? "text-lg font-semibold text-slate-900"
                      : "text-lg font-semibold text-white"
                  }
                >
                  Price Trend
                </h2>
                <p className={["mt-1 text-sm", mutedText].join(" ")}>
                  {selectedCoin
                    ? `${selectedCoin.name} (${selectedCoin.symbol.toUpperCase()})`
                    : "Select a coin"}
                </p>
              </div>
              <div
                className={[
                  "flex items-center gap-2 rounded-xl p-1",
                  isLight
                    ? "border border-slate-200 bg-slate-50"
                    : "border border-slate-800 bg-slate-900/70",
                ].join(" ")}
              >
                <button
                  type="button"
                  onClick={() => setChartDays(1)}
                  className={[
                    "rounded-lg px-3 py-1.5 text-xs font-medium transition",
                    chartDays === 1
                      ? "bg-cyan-500 text-white"
                      : isLight
                        ? "text-slate-700 hover:bg-slate-100"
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
                      : isLight
                        ? "text-slate-700 hover:bg-slate-100"
                        : "text-slate-300 hover:bg-slate-800",
                  ].join(" ")}
                >
                  7D
                </button>
              </div>
            </div>

            {chartLoading && (
              <p className={["text-sm", mutedText].join(" ")}>
                Loading chart...
              </p>
            )}

            {!chartLoading && chartPoints.length > 0 && (
              <div className="space-y-3">
                <svg
                  viewBox="0 0 680 220"
                  className={["w-full rounded-2xl p-2", softPanel].join(" ")}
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
                <p className={["text-xs", mutedText].join(" ")}>
                  {chartDays === 1 ? "Intraday movement" : "Last 7 days"} from
                  CoinGecko market chart endpoint.
                </p>
              </div>
            )}

            {!chartLoading && chartPoints.length === 0 && (
              <p
                className={[
                  "rounded-2xl border p-4 text-sm",
                  softPanel,
                  mutedText,
                ].join(" ")}
              >
                Chart data unavailable for the selected coin.
              </p>
            )}
          </div>

          <div className={["rounded-3xl p-5 shadow-sm", surfaceCard].join(" ")}>
            <div className="mb-3 flex items-center justify-between">
              <h2
                className={
                  isLight
                    ? "text-lg font-semibold text-slate-900"
                    : "text-lg font-semibold text-white"
                }
              >
                Watchlist Preview
              </h2>
              <span
                className={[
                  "text-xs uppercase tracking-[0.16em]",
                  mutedText,
                ].join(" ")}
              >
                {watchlistPreview.length} items
              </span>
            </div>

            {watchlistPreview.length === 0 ? (
              <p
                className={[
                  "rounded-2xl border p-4 text-sm",
                  softPanel,
                  mutedText,
                ].join(" ")}
              >
                No watchlist coins yet. Add assets from Live Market.
              </p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {watchlistPreview.map((coin) => {
                  const positive = coin.priceChangePercentage24h >= 0;
                  return (
                    <div
                      key={coin.id}
                      className={[
                        "rounded-2xl p-3 transition hover:-translate-y-0.5",
                        softPanel,
                      ].join(" ")}
                    >
                      <div className="flex items-center gap-2">
                        <img
                          src={coin.image}
                          alt={coin.name}
                          className="h-6 w-6 rounded-full"
                          loading="lazy"
                        />
                        <p
                          className={
                            isLight
                              ? "text-sm font-semibold text-slate-900"
                              : "text-sm font-semibold text-white"
                          }
                        >
                          {coin.symbol.toUpperCase()}
                        </p>
                      </div>
                      <p className={["mt-2 text-xs", mutedText].join(" ")}>
                        {formatCurrency(coin.currentPrice)}
                      </p>
                      <p
                        className={[
                          "mt-1 text-xs font-semibold",
                          positive ? "text-emerald-500" : "text-rose-500",
                        ].join(" ")}
                      >
                        {positive ? "+" : ""}
                        {coin.priceChangePercentage24h.toFixed(2)}%
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <aside className="space-y-6 xl:col-span-1">
          <div className={["rounded-3xl p-4 shadow-sm", surfaceCard].join(" ")}>
            <p
              className={[
                "text-xs uppercase tracking-[0.22em]",
                mutedText,
              ].join(" ")}
            >
              Market Stats
            </p>
            <div className="mt-3 space-y-3">
              <div className={["rounded-2xl p-3", softPanel].join(" ")}>
                <p className={["text-xs", mutedText].join(" ")}>Fear & Greed</p>
                <p
                  className={
                    isLight
                      ? "mt-2 text-lg font-semibold text-slate-900"
                      : "mt-2 text-lg font-semibold text-white"
                  }
                >
                  62 / 100
                </p>
              </div>
              <div className={["rounded-2xl p-3", softPanel].join(" ")}>
                <p className={["text-xs", mutedText].join(" ")}>
                  BTC Dominance
                </p>
                <p
                  className={
                    isLight
                      ? "mt-2 text-lg font-semibold text-slate-900"
                      : "mt-2 text-lg font-semibold text-white"
                  }
                >
                  {marketDominance.toFixed(2)}%
                </p>
              </div>
              <div className={["rounded-2xl p-3", softPanel].join(" ")}>
                <p className={["text-xs", mutedText].join(" ")}>
                  Total Market Cap
                </p>
                <p
                  className={
                    isLight
                      ? "mt-2 text-lg font-semibold text-slate-900"
                      : "mt-2 text-lg font-semibold text-white"
                  }
                >
                  {formatCompactCurrency(totalMarketCap)}
                </p>
              </div>
              <div className={["rounded-2xl p-3", softPanel].join(" ")}>
                <p className={["text-xs", mutedText].join(" ")}>24h Volume</p>
                <p
                  className={
                    isLight
                      ? "mt-2 text-lg font-semibold text-slate-900"
                      : "mt-2 text-lg font-semibold text-white"
                  }
                >
                  {formatCompactCurrency(totalVolume)}
                </p>
              </div>
            </div>
          </div>

          <div className={["rounded-3xl p-4 shadow-sm", surfaceCard].join(" ")}>
            <p
              className={[
                "text-xs uppercase tracking-[0.22em]",
                mutedText,
              ].join(" ")}
            >
              Top Gainers / Top Losers
            </p>
            <div className="mt-3 grid gap-3">
              <div className={["rounded-2xl p-3", softPanel].join(" ")}>
                <p className="text-sm font-semibold text-emerald-500">
                  Top Gainers
                </p>
                <div className="mt-2 space-y-2">
                  {topGainers.slice(0, 4).map((coin) => (
                    <div
                      key={coin.id}
                      className="flex items-center justify-between rounded-xl px-2 py-1.5"
                    >
                      <span
                        className={
                          isLight
                            ? "text-sm font-medium text-slate-900"
                            : "text-sm font-medium text-white"
                        }
                      >
                        {coin.symbol.toUpperCase()}
                      </span>
                      <span className="text-sm font-semibold text-emerald-500">
                        +{coin.priceChangePercentage24h.toFixed(2)}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>
              <div className={["rounded-2xl p-3", softPanel].join(" ")}>
                <p className="text-sm font-semibold text-rose-500">
                  Top Losers
                </p>
                <div className="mt-2 space-y-2">
                  {topLosers.slice(0, 4).map((coin) => (
                    <div
                      key={coin.id}
                      className="flex items-center justify-between rounded-xl px-2 py-1.5"
                    >
                      <span
                        className={
                          isLight
                            ? "text-sm font-medium text-slate-900"
                            : "text-sm font-medium text-white"
                        }
                      >
                        {coin.symbol.toUpperCase()}
                      </span>
                      <span className="text-sm font-semibold text-rose-500">
                        {coin.priceChangePercentage24h.toFixed(2)}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </SectionPage>
  );
}
