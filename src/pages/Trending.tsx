import { useEffect, useMemo, useState } from "react";
import { SectionPage } from "../components/SectionPage";
import { useOutletContext } from "react-router-dom";
import { fetchMarkets, type MarketCoin } from "../lib/api/coingeckoClient";
import type { LayoutOutletContext } from "../components/Layout";

function formatCompactCurrency(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    notation: "compact",
    maximumFractionDigits: 2,
  }).format(value);
}

export function TrendingPage() {
  const { theme } = useOutletContext<LayoutOutletContext>();
  const [coins, setCoins] = useState<MarketCoin[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const isLight = theme === "light";
  const surfaceCard = isLight
    ? "border border-slate-200 bg-white text-slate-900"
    : "border border-slate-800/70 bg-slate-950/70 text-slate-100";
  const softPanel = isLight
    ? "border border-slate-200 bg-slate-50 text-slate-900"
    : "border border-slate-800/70 bg-slate-900/50 text-slate-100";
  const mutedText = isLight ? "text-slate-600" : "text-slate-400";

  useEffect(() => {
    let active = true;

    const load = async () => {
      try {
        setLoading(true);
        const data = await fetchMarkets("usd", 1, 80);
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
            : "Failed to load trending data.";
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

  const topGainers = useMemo(
    () =>
      [...coins]
        .sort((a, b) => b.priceChangePercentage24h - a.priceChangePercentage24h)
        .slice(0, 8),
    [coins],
  );

  const topLosers = useMemo(
    () =>
      [...coins]
        .sort((a, b) => a.priceChangePercentage24h - b.priceChangePercentage24h)
        .slice(0, 8),
    [coins],
  );

  const volumeLeaders = useMemo(
    () => [...coins].sort((a, b) => b.totalVolume - a.totalVolume).slice(0, 8),
    [coins],
  );

  const renderList = (
    title: string,
    items: MarketCoin[],
    mode: "percent" | "volume",
  ) => (
    <div className={["rounded-3xl p-4", surfaceCard].join(" ")}>
      <h2
        className={
          isLight
            ? "mb-3 px-2 text-lg font-semibold text-slate-900"
            : "mb-3 px-2 text-lg font-semibold text-white"
        }
      >
        {title}
      </h2>
      <div className="space-y-2">
        {items.map((coin) => {
          const positive = coin.priceChangePercentage24h >= 0;
          return (
            <div
              key={coin.id}
              className={[
                "flex items-center justify-between rounded-2xl px-3 py-2.5",
                softPanel,
              ].join(" ")}
            >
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
                        ? "text-sm font-semibold text-slate-900"
                        : "text-sm font-semibold text-white"
                    }
                  >
                    {coin.name}
                  </p>
                  <p
                    className={[
                      "text-xs uppercase tracking-[0.14em]",
                      mutedText,
                    ].join(" ")}
                  >
                    {coin.symbol}
                  </p>
                </div>
              </div>
              <p
                className={[
                  "text-sm font-semibold",
                  mode === "percent"
                    ? positive
                      ? "text-emerald-300"
                      : "text-rose-300"
                    : "text-cyan-200",
                ].join(" ")}
              >
                {mode === "percent"
                  ? `${positive ? "+" : ""}${coin.priceChangePercentage24h.toFixed(2)}%`
                  : formatCompactCurrency(coin.totalVolume)}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <SectionPage
      title="Trending Coins"
      description="Monitor momentum with live top gainers, sharpest pullbacks, and highest-volume assets."
    >
      {loading && (
        <p
          className={["rounded-3xl p-6 text-sm", surfaceCard, mutedText].join(
            " ",
          )}
        >
          Loading trending feed...
        </p>
      )}
      {!loading && error && (
        <p className="rounded-3xl border border-rose-500/35 bg-rose-500/10 p-6 text-sm text-rose-600">
          {error}
        </p>
      )}
      {!loading && !error && (
        <div className="grid gap-4 xl:grid-cols-3">
          {renderList("Top Gainers", topGainers, "percent")}
          {renderList("Top Losers", topLosers, "percent")}
          {renderList("Volume Leaders", volumeLeaders, "volume")}
        </div>
      )}
    </SectionPage>
  );
}
