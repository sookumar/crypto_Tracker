import { useEffect, useMemo, useState } from "react";
import { SectionPage } from "../components/SectionPage";
import { useOutletContext } from "react-router-dom";
import {
  fetchBackendPortfolio,
  saveBackendPortfolio,
} from "../lib/api/backendClient";
import { fetchMarkets, type MarketCoin } from "../lib/api/coingeckoClient";
import {
  loadPortfolio,
  removeHolding,
  savePortfolio,
  summarizePortfolio,
  type Holding,
  upsertHolding,
} from "../features/portfolio/portfolioStore";
import type { LayoutOutletContext } from "../components/Layout";

function formatCurrency(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: value < 1 ? 4 : 2,
  }).format(value);
}

export function PortfolioPage() {
  const { theme } = useOutletContext<LayoutOutletContext>();
  const [coins, setCoins] = useState<MarketCoin[]>([]);
  const [holdings, setHoldings] = useState<Holding[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [coinId, setCoinId] = useState("");
  const [amount, setAmount] = useState("");
  const [avgBuyPrice, setAvgBuyPrice] = useState("");

  useEffect(() => {
    let active = true;

    const load = async () => {
      try {
        setLoading(true);
        const [market, backendPortfolio] = await Promise.all([
          fetchMarkets("usd", 1, 120),
          fetchBackendPortfolio().catch(() => null),
        ]);

        if (!active) {
          return;
        }

        setCoins(market);

        const initial = backendPortfolio ?? loadPortfolio();
        setHoldings(initial);
        savePortfolio(initial);

        if (market.length > 0) {
          setCoinId(market[0].id);
        }

        setError(null);
      } catch (loadError) {
        if (!active) {
          return;
        }

        const message =
          loadError instanceof Error
            ? loadError.message
            : "Failed to load portfolio.";
        setError(message);
        setHoldings(loadPortfolio());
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

  const selectedCoin = useMemo(
    () => coins.find((coin) => coin.id === coinId) ?? null,
    [coinId, coins],
  );

  const summary = useMemo(
    () => summarizePortfolio(holdings, coins),
    [holdings, coins],
  );

  const isLight = theme === "light";
  const surfaceCard = isLight
    ? "border border-slate-200 bg-white text-slate-900"
    : "border border-slate-800/70 bg-slate-950/70 text-slate-100";
  const softPanel = isLight
    ? "border border-slate-200 bg-slate-50 text-slate-900"
    : "border border-slate-800 bg-slate-900/45 text-slate-100";
  const mutedText = isLight ? "text-slate-600" : "text-slate-400";

  const submitHolding = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const parsedAmount = Number(amount);
    const parsedAvg = avgBuyPrice.trim() ? Number(avgBuyPrice) : undefined;

    if (!coinId || !Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      return;
    }

    const nextHolding: Holding = {
      coinId,
      amount: parsedAmount,
      avgBuyPrice: parsedAvg,
    };

    setHoldings((current) => {
      const next = upsertHolding(current, nextHolding);
      savePortfolio(next);
      void saveBackendPortfolio(next);
      return next;
    });

    setAmount("");
    setAvgBuyPrice("");
  };

  const removeCoinHolding = (targetCoinId: string) => {
    setHoldings((current) => {
      const next = removeHolding(current, targetCoinId);
      savePortfolio(next);
      void saveBackendPortfolio(next);
      return next;
    });
  };

  return (
    <SectionPage
      title="Portfolio"
      description="Manage holdings, monitor real-time valuation, and track portfolio performance against live prices."
    >
      <div className="grid gap-4 md:grid-cols-3">
        <div className={["rounded-3xl p-5", surfaceCard].join(" ")}>
          <p
            className={["text-xs uppercase tracking-[0.22em]", mutedText].join(
              " ",
            )}
          >
            Total Value
          </p>
          <p
            className={
              isLight
                ? "mt-3 text-2xl font-semibold text-slate-900"
                : "mt-3 text-2xl font-semibold text-white"
            }
          >
            {formatCurrency(summary.totalValue)}
          </p>
        </div>
        <div className={["rounded-3xl p-5", surfaceCard].join(" ")}>
          <p
            className={["text-xs uppercase tracking-[0.22em]", mutedText].join(
              " ",
            )}
          >
            Cost Basis
          </p>
          <p
            className={
              isLight
                ? "mt-3 text-2xl font-semibold text-slate-900"
                : "mt-3 text-2xl font-semibold text-white"
            }
          >
            {formatCurrency(summary.totalCost)}
          </p>
        </div>
        <div className={["rounded-3xl p-5", surfaceCard].join(" ")}>
          <p
            className={["text-xs uppercase tracking-[0.22em]", mutedText].join(
              " ",
            )}
          >
            Unrealized P/L
          </p>
          <p
            className={[
              "mt-3 text-2xl font-semibold",
              summary.totalPnl >= 0 ? "text-emerald-300" : "text-rose-300",
            ].join(" ")}
          >
            {summary.totalPnl >= 0 ? "+" : ""}
            {formatCurrency(summary.totalPnl)}
          </p>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_1.4fr]">
        <form
          onSubmit={submitHolding}
          className={["rounded-3xl p-6", surfaceCard].join(" ")}
        >
          <h2
            className={
              isLight
                ? "text-lg font-semibold text-slate-900"
                : "text-lg font-semibold text-white"
            }
          >
            Add / Update Holding
          </h2>

          {error && (
            <p className="mt-4 rounded-2xl border border-rose-500/35 bg-rose-500/10 p-3 text-sm text-rose-600">
              {error}
            </p>
          )}

          <label className={["mt-4 block text-sm", mutedText].join(" ")}>
            Coin
            <select
              value={coinId}
              onChange={(event) => setCoinId(event.target.value)}
              className={[
                "mt-2 w-full rounded-2xl px-3 py-2.5 text-sm outline-none",
                isLight
                  ? "border border-slate-200 bg-white text-slate-900"
                  : "border border-slate-800 bg-slate-900/90 text-slate-100",
              ].join(" ")}
              required
            >
              {coins.map((coin) => (
                <option key={coin.id} value={coin.id}>
                  {coin.name} ({coin.symbol.toUpperCase()})
                </option>
              ))}
            </select>
          </label>

          <label className={["mt-4 block text-sm", mutedText].join(" ")}>
            Amount
            <input
              type="number"
              step="any"
              min="0"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              className={[
                "mt-2 w-full rounded-2xl px-3 py-2.5 text-sm outline-none",
                isLight
                  ? "border border-slate-200 bg-white text-slate-900"
                  : "border border-slate-800 bg-slate-900/90 text-slate-100",
              ].join(" ")}
              placeholder="0.0"
              required
            />
          </label>

          <label className={["mt-4 block text-sm", mutedText].join(" ")}>
            Avg Buy Price (optional)
            <input
              type="number"
              step="any"
              min="0"
              value={avgBuyPrice}
              onChange={(event) => setAvgBuyPrice(event.target.value)}
              className={[
                "mt-2 w-full rounded-2xl px-3 py-2.5 text-sm outline-none",
                isLight
                  ? "border border-slate-200 bg-white text-slate-900"
                  : "border border-slate-800 bg-slate-900/90 text-slate-100",
              ].join(" ")}
              placeholder={
                selectedCoin
                  ? String(selectedCoin.currentPrice.toFixed(2))
                  : "0.0"
              }
            />
          </label>

          <button
            type="submit"
            className="mt-5 w-full rounded-2xl bg-gradient-to-r from-cyan-500 to-emerald-400 px-4 py-2.5 text-sm font-semibold text-white"
            disabled={loading || coins.length === 0}
          >
            Save Holding
          </button>
        </form>

        <div className={["rounded-3xl p-4", surfaceCard].join(" ")}>
          <h2
            className={
              isLight
                ? "mb-3 px-2 text-lg font-semibold text-slate-900"
                : "mb-3 px-2 text-lg font-semibold text-white"
            }
          >
            Your Holdings
          </h2>
          {summary.rows.length === 0 ? (
            <p
              className={["rounded-2xl p-4 text-sm", softPanel, mutedText].join(
                " ",
              )}
            >
              No holdings yet. Add your first coin on the left panel.
            </p>
          ) : (
            <div
              className={[
                "overflow-auto rounded-2xl",
                isLight
                  ? "border border-slate-200 bg-white"
                  : "border border-slate-800/70",
              ].join(" ")}
            >
              <table className="w-full min-w-[780px] text-left text-sm">
                <thead
                  className={[
                    "text-xs uppercase tracking-[0.16em]",
                    isLight
                      ? "bg-slate-50 text-slate-500"
                      : "bg-slate-950/95 text-slate-400",
                  ].join(" ")}
                >
                  <tr>
                    <th className="px-3 py-3 font-medium">Coin</th>
                    <th className="px-3 py-3 font-medium">Amount</th>
                    <th className="px-3 py-3 font-medium">Current Price</th>
                    <th className="px-3 py-3 font-medium">Value</th>
                    <th className="px-3 py-3 font-medium">P/L</th>
                    <th className="px-3 py-3 font-medium">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {summary.rows.map((row) => {
                    const coin = coins.find((item) => item.id === row.coinId);
                    return (
                      <tr
                        key={row.coinId}
                        className={[
                          "border-t transition",
                          isLight
                            ? "border-slate-200 hover:bg-slate-50"
                            : "border-slate-800/70 hover:bg-slate-900/55",
                        ].join(" ")}
                      >
                        <td className="px-3 py-3">
                          <p
                            className={
                              isLight
                                ? "font-semibold text-slate-900"
                                : "font-semibold text-white"
                            }
                          >
                            {coin?.name ?? row.coinId}
                          </p>
                          <p
                            className={[
                              "text-xs uppercase tracking-[0.14em]",
                              mutedText,
                            ].join(" ")}
                          >
                            {coin?.symbol ?? "n/a"}
                          </p>
                        </td>
                        <td
                          className={
                            isLight
                              ? "px-3 py-3 text-slate-700"
                              : "px-3 py-3 text-slate-300"
                          }
                        >
                          {row.amount}
                        </td>
                        <td
                          className={
                            isLight
                              ? "px-3 py-3 text-slate-700"
                              : "px-3 py-3 text-slate-300"
                          }
                        >
                          {formatCurrency(row.currentPrice)}
                        </td>
                        <td
                          className={
                            isLight
                              ? "px-3 py-3 text-slate-900"
                              : "px-3 py-3 text-slate-100"
                          }
                        >
                          {formatCurrency(row.currentValue)}
                        </td>
                        <td
                          className={[
                            "px-3 py-3 font-medium",
                            row.pnl >= 0 ? "text-emerald-300" : "text-rose-300",
                          ].join(" ")}
                        >
                          {row.pnl >= 0 ? "+" : ""}
                          {formatCurrency(row.pnl)} ({row.pnlPct.toFixed(2)}%)
                        </td>
                        <td className="px-3 py-3">
                          <button
                            type="button"
                            onClick={() => removeCoinHolding(row.coinId)}
                            className={[
                              "rounded-xl border px-3 py-1.5 text-xs font-semibold transition",
                              isLight
                                ? "border-slate-200 bg-white text-slate-700 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600"
                                : "border-slate-700 bg-slate-900 text-slate-200 hover:border-rose-400/40 hover:bg-rose-500/10 hover:text-rose-100",
                            ].join(" ")}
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
          )}
        </div>
      </div>
    </SectionPage>
  );
}
