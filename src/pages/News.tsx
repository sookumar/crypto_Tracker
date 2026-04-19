import { useEffect, useMemo, useState } from "react";
import { SectionPage } from "../components/SectionPage";
import { useOutletContext } from "react-router-dom";
import { fetchMarkets, type MarketCoin } from "../lib/api/coingeckoClient";
import type { LayoutOutletContext } from "../components/Layout";

type Bulletin = {
  id: string;
  title: string;
  detail: string;
  tone: "up" | "down" | "neutral";
};

function formatCompactCurrency(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    notation: "compact",
    maximumFractionDigits: 2,
  }).format(value);
}

function buildBulletins(coins: MarketCoin[]): Bulletin[] {
  if (coins.length === 0) {
    return [];
  }

  const gainers = [...coins]
    .sort((a, b) => b.priceChangePercentage24h - a.priceChangePercentage24h)
    .slice(0, 3);
  const losers = [...coins]
    .sort((a, b) => a.priceChangePercentage24h - b.priceChangePercentage24h)
    .slice(0, 2);
  const liquid = [...coins]
    .sort((a, b) => b.totalVolume - a.totalVolume)
    .slice(0, 2);

  const bulletins: Bulletin[] = [];

  gainers.forEach((coin) => {
    bulletins.push({
      id: `up-${coin.id}`,
      title: `${coin.name} extends intraday strength`,
      detail: `${coin.symbol.toUpperCase()} is up ${coin.priceChangePercentage24h.toFixed(2)}% with market cap near ${formatCompactCurrency(coin.marketCap)}.`,
      tone: "up",
    });
  });

  losers.forEach((coin) => {
    bulletins.push({
      id: `down-${coin.id}`,
      title: `${coin.name} sees pressure`,
      detail: `${coin.symbol.toUpperCase()} is down ${Math.abs(coin.priceChangePercentage24h).toFixed(2)}% over 24h, a potential volatility watch signal.`,
      tone: "down",
    });
  });

  liquid.forEach((coin) => {
    bulletins.push({
      id: `vol-${coin.id}`,
      title: `${coin.name} dominates turnover`,
      detail: `24h traded volume for ${coin.symbol.toUpperCase()} is ${formatCompactCurrency(coin.totalVolume)}, indicating high market participation.`,
      tone: "neutral",
    });
  });

  return bulletins.slice(0, 8);
}

export function NewsPage() {
  const { theme } = useOutletContext<LayoutOutletContext>();
  const [coins, setCoins] = useState<MarketCoin[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const isLight = theme === "light";
  const surfaceCard = isLight
    ? "border border-slate-200 bg-white text-slate-900"
    : "border border-slate-800/70 bg-slate-950/70 text-slate-100";
  const mutedText = isLight ? "text-slate-600" : "text-slate-400";

  useEffect(() => {
    let active = true;

    const load = async () => {
      try {
        setLoading(true);
        const data = await fetchMarkets("usd", 1, 30);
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
            : "Failed to load news context.";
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

  const bulletins = useMemo(() => buildBulletins(coins), [coins]);

  return (
    <SectionPage
      title="News"
      description="Auto-generated market intelligence feed from live price, momentum, and volume signals."
    >
      {loading && (
        <p
          className={["rounded-3xl p-6 text-sm", surfaceCard, mutedText].join(
            " ",
          )}
        >
          Loading market intelligence...
        </p>
      )}
      {!loading && error && (
        <p className="rounded-3xl border border-rose-500/35 bg-rose-500/10 p-6 text-sm text-rose-600">
          {error}
        </p>
      )}

      {!loading && !error && (
        <div className="grid gap-4 lg:grid-cols-2">
          {bulletins.map((item) => (
            <article
              key={item.id}
              className={[
                "rounded-3xl border p-5",
                item.tone === "up" &&
                  (isLight
                    ? "border-emerald-200 bg-emerald-50"
                    : "border-emerald-500/30 bg-emerald-500/10"),
                item.tone === "down" &&
                  (isLight
                    ? "border-rose-200 bg-rose-50"
                    : "border-rose-500/30 bg-rose-500/10"),
                item.tone === "neutral" &&
                  (isLight
                    ? "border-slate-200 bg-white"
                    : "border-slate-800/70 bg-slate-950/70"),
              ].join(" ")}
            >
              <p
                className={[
                  "text-xs uppercase tracking-[0.2em]",
                  mutedText,
                ].join(" ")}
              >
                {new Date().toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </p>
              <h2
                className={
                  isLight
                    ? "mt-2 text-xl font-semibold text-slate-900"
                    : "mt-2 text-xl font-semibold text-white"
                }
              >
                {item.title}
              </h2>
              <p
                className={
                  isLight
                    ? "mt-3 text-sm leading-6 text-slate-700"
                    : "mt-3 text-sm leading-6 text-slate-300"
                }
              >
                {item.detail}
              </p>
            </article>
          ))}
        </div>
      )}

      {!loading && !error && bulletins.length === 0 && (
        <p
          className={["rounded-3xl p-6 text-sm", surfaceCard, mutedText].join(
            " ",
          )}
        >
          No market bulletins available yet.
        </p>
      )}
    </SectionPage>
  );
}
