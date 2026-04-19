import { useEffect, useMemo, useState } from "react";
import { SectionPage } from "../components/SectionPage";
import { fetchMarkets, type MarketCoin } from "../lib/api/coingeckoClient";

function formatCompactCurrency(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    notation: "compact",
    maximumFractionDigits: 2,
  }).format(value);
}

export function OverviewPage() {
  const [coins, setCoins] = useState<MarketCoin[]>([]);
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
        const data = await fetchMarkets("usd", 1, 50);
        if (!active) {
          return;
        }

        setCoins(data);
        setError(null);
      } catch (loadError) {
        if (!active) {
          return;
        }

        const message =
          loadError instanceof Error
            ? loadError.message
            : "Failed to load market overview.";
        setError(message);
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

  const stats = useMemo(() => {
    const totalMarketCap = coins.reduce((sum, coin) => sum + coin.marketCap, 0);
    const totalVolume = coins.reduce((sum, coin) => sum + coin.totalVolume, 0);
    const gainers = coins.filter(
      (coin) => coin.priceChangePercentage24h >= 0,
    ).length;
    const losers = coins.length - gainers;
    const btc = coins.find((coin) => coin.symbol.toLowerCase() === "btc");
    const btcDominance =
      totalMarketCap > 0 && btc ? (btc.marketCap / totalMarketCap) * 100 : 0;

    return { totalMarketCap, totalVolume, gainers, losers, btcDominance };
  }, [coins]);

  const filteredCoins = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();

    return [...coins]
      .sort((left, right) => left.marketCapRank - right.marketCapRank)
      .filter((coin) => {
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

  const pageSize = 10;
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

  return (
    <SectionPage
      title="Market Overview"
      description="Quick snapshot of market structure, liquidity, and top-cap asset distribution."
    >
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-3xl border border-slate-800/70 bg-slate-950/70 p-5">
          <p className="text-xs uppercase tracking-[0.22em] text-slate-500">
            Market Cap
          </p>
          <p className="mt-3 text-2xl font-semibold text-white">
            {formatCompactCurrency(stats.totalMarketCap)}
          </p>
        </div>
        <div className="rounded-3xl border border-slate-800/70 bg-slate-950/70 p-5">
          <p className="text-xs uppercase tracking-[0.22em] text-slate-500">
            24H Volume
          </p>
          <p className="mt-3 text-2xl font-semibold text-white">
            {formatCompactCurrency(stats.totalVolume)}
          </p>
        </div>
        <div className="rounded-3xl border border-slate-800/70 bg-slate-950/70 p-5">
          <p className="text-xs uppercase tracking-[0.22em] text-slate-500">
            Gainers / Losers
          </p>
          <p className="mt-3 text-2xl font-semibold text-white">
            {stats.gainers} / {stats.losers}
          </p>
        </div>
        <div className="rounded-3xl border border-slate-800/70 bg-slate-950/70 p-5">
          <p className="text-xs uppercase tracking-[0.22em] text-slate-500">
            BTC Dominance
          </p>
          <p className="mt-3 text-2xl font-semibold text-white">
            {stats.btcDominance.toFixed(2)}%
          </p>
        </div>
      </div>

      <div className="rounded-3xl border border-slate-800/70 bg-slate-950/70 p-4">
        <h2 className="mb-3 px-2 text-lg font-semibold text-white">
          Top Market Cap Assets
        </h2>

        <div className="mb-3 grid gap-3 rounded-2xl border border-slate-800/70 bg-slate-900/45 p-3 md:grid-cols-[1fr_auto_auto]">
          <input
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder="Search market overview"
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

        {loading && (
          <p className="px-2 pb-2 text-sm text-slate-400">
            Loading overview...
          </p>
        )}
        {!loading && error && (
          <p className="mx-2 rounded-2xl border border-rose-500/35 bg-rose-500/10 p-4 text-sm text-rose-100">
            {error}
          </p>
        )}

        {!loading && !error && (
          <div className="overflow-auto rounded-2xl border border-slate-800/70">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="bg-slate-950/95 text-xs uppercase tracking-[0.16em] text-slate-400">
                <tr>
                  <th className="px-4 py-3 font-medium">Rank</th>
                  <th className="px-4 py-3 font-medium">Asset</th>
                  <th className="px-4 py-3 font-medium">Price</th>
                  <th className="px-4 py-3 font-medium">24H %</th>
                  <th className="px-4 py-3 font-medium">Market Cap</th>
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
                      <td className="px-4 py-3 text-slate-300">
                        #{coin.marketCapRank}
                      </td>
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
                        {formatCompactCurrency(coin.currentPrice)}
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
                        {formatCompactCurrency(coin.marketCap)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {!loading && !error && filteredCoins.length === 0 && (
          <p className="mt-3 rounded-2xl border border-slate-800/70 bg-slate-900/45 p-4 text-sm text-slate-400">
            No coins matched your search/filter criteria.
          </p>
        )}

        {!loading && !error && filteredCoins.length > 0 && (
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
    </SectionPage>
  );
}
