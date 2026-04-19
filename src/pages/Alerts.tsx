import { useEffect, useMemo, useState } from "react";
import { SectionPage } from "../components/SectionPage";
import { useOutletContext } from "react-router-dom";
import {
  fetchBackendAlerts,
  saveBackendAlerts,
} from "../lib/api/backendClient";
import { fetchMarkets, type MarketCoin } from "../lib/api/coingeckoClient";
import {
  evaluateAlerts,
  loadAlerts,
  removeAlert,
  saveAlerts,
  type AlertDirection,
  type PriceAlert,
  upsertAlert,
} from "../features/alerts/alertsEngine";
import type { LayoutOutletContext } from "../components/Layout";

function formatCurrency(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: value < 1 ? 4 : 2,
  }).format(value);
}

export function AlertsPage() {
  const { theme } = useOutletContext<LayoutOutletContext>();
  const [coins, setCoins] = useState<MarketCoin[]>([]);
  const [alerts, setAlerts] = useState<PriceAlert[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [coinId, setCoinId] = useState("");
  const [direction, setDirection] = useState<AlertDirection>("above");
  const [targetPrice, setTargetPrice] = useState("");

  const isLight = theme === "light";
  const surfaceCard = isLight
    ? "border border-slate-200 bg-white text-slate-900"
    : "border border-slate-800/70 bg-slate-950/70 text-slate-100";
  const softPanel = isLight
    ? "border border-slate-200 bg-slate-50 text-slate-900"
    : "border border-slate-800/70 bg-slate-900/45 text-slate-100";
  const mutedText = isLight ? "text-slate-600" : "text-slate-400";

  useEffect(() => {
    let active = true;

    const load = async () => {
      try {
        setLoading(true);
        const [market, backendAlerts] = await Promise.all([
          fetchMarkets("usd", 1, 120),
          fetchBackendAlerts().catch(() => null),
        ]);

        if (!active) {
          return;
        }

        setCoins(market);
        if (market.length > 0) {
          setCoinId(market[0].id);
        }

        const initialAlerts = backendAlerts ?? loadAlerts();
        setAlerts(initialAlerts);
        saveAlerts(initialAlerts);
        setError(null);
      } catch (loadError) {
        if (!active) {
          return;
        }

        const message =
          loadError instanceof Error
            ? loadError.message
            : "Failed to load alerts.";
        setError(message);
        setAlerts(loadAlerts());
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

  const triggeredAlerts = useMemo(
    () => evaluateAlerts(alerts, coins),
    [alerts, coins],
  );

  const createAlert = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const parsedTarget = Number(targetPrice);

    if (!coinId || !Number.isFinite(parsedTarget) || parsedTarget <= 0) {
      return;
    }

    const alert: PriceAlert = {
      id:
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(16).slice(2)}`,
      coinId,
      direction,
      targetPrice: parsedTarget,
      enabled: true,
      createdAt: Date.now(),
    };

    setAlerts((current) => {
      const next = upsertAlert(current, alert);
      saveAlerts(next);
      void saveBackendAlerts(next);
      return next;
    });

    setTargetPrice("");
  };

  const deleteAlert = (alertId: string) => {
    setAlerts((current) => {
      const next = removeAlert(current, alertId);
      saveAlerts(next);
      void saveBackendAlerts(next);
      return next;
    });
  };

  const toggleEnabled = (alertId: string) => {
    setAlerts((current) => {
      const target = current.find((alert) => alert.id === alertId);
      if (!target) {
        return current;
      }

      const next = upsertAlert(current, {
        ...target,
        enabled: !target.enabled,
      });
      saveAlerts(next);
      void saveBackendAlerts(next);
      return next;
    });
  };

  return (
    <SectionPage
      title="Alerts"
      description="Create, toggle, and monitor price alerts with automatic trigger evaluation against live prices."
    >
      <div className="grid gap-6 xl:grid-cols-[1fr_1.4fr]">
        <form
          onSubmit={createAlert}
          className={["rounded-3xl p-6", surfaceCard].join(" ")}
        >
          <h2
            className={
              isLight
                ? "text-lg font-semibold text-slate-900"
                : "text-lg font-semibold text-white"
            }
          >
            Create Alert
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
            Direction
            <select
              value={direction}
              onChange={(event) =>
                setDirection(event.target.value === "below" ? "below" : "above")
              }
              className={[
                "mt-2 w-full rounded-2xl px-3 py-2.5 text-sm outline-none",
                isLight
                  ? "border border-slate-200 bg-white text-slate-900"
                  : "border border-slate-800 bg-slate-900/90 text-slate-100",
              ].join(" ")}
            >
              <option value="above">Above target price</option>
              <option value="below">Below target price</option>
            </select>
          </label>

          <label className={["mt-4 block text-sm", mutedText].join(" ")}>
            Target Price
            <input
              type="number"
              min="0"
              step="any"
              value={targetPrice}
              onChange={(event) => setTargetPrice(event.target.value)}
              className={[
                "mt-2 w-full rounded-2xl px-3 py-2.5 text-sm outline-none",
                isLight
                  ? "border border-slate-200 bg-white text-slate-900"
                  : "border border-slate-800 bg-slate-900/90 text-slate-100",
              ].join(" ")}
              placeholder="0.00"
              required
            />
          </label>

          <button
            type="submit"
            disabled={loading || coins.length === 0}
            className="mt-5 w-full rounded-2xl bg-gradient-to-r from-cyan-500 to-emerald-400 px-4 py-2.5 text-sm font-semibold text-white"
          >
            Save Alert
          </button>
        </form>

        <div className="space-y-4">
          <div className={["rounded-3xl p-4", surfaceCard].join(" ")}>
            <h2
              className={
                isLight
                  ? "mb-3 px-2 text-lg font-semibold text-slate-900"
                  : "mb-3 px-2 text-lg font-semibold text-white"
              }
            >
              Active Alerts
            </h2>
            {alerts.length === 0 ? (
              <p
                className={[
                  "rounded-2xl p-4 text-sm",
                  softPanel,
                  mutedText,
                ].join(" ")}
              >
                No alerts yet. Create one from the form.
              </p>
            ) : (
              <div className="space-y-2">
                {alerts.map((alert) => {
                  const coin = coins.find((entry) => entry.id === alert.coinId);
                  return (
                    <div
                      key={alert.id}
                      className={["rounded-2xl p-4", softPanel].join(" ")}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p
                            className={
                              isLight
                                ? "font-semibold text-slate-900"
                                : "font-semibold text-white"
                            }
                          >
                            {coin?.name ?? alert.coinId}
                          </p>
                          <p className={["text-sm", mutedText].join(" ")}>
                            Trigger when price goes {alert.direction}{" "}
                            {formatCurrency(alert.targetPrice)}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => toggleEnabled(alert.id)}
                            className={[
                              "rounded-xl border px-3 py-1.5 text-xs font-semibold transition",
                              alert.enabled
                                ? isLight
                                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                  : "border-emerald-400/40 bg-emerald-500/15 text-emerald-200"
                                : isLight
                                  ? "border-slate-200 bg-white text-slate-600"
                                  : "border-slate-700 bg-slate-900 text-slate-300",
                            ].join(" ")}
                          >
                            {alert.enabled ? "Enabled" : "Disabled"}
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteAlert(alert.id)}
                            className={[
                              "rounded-xl border px-3 py-1.5 text-xs font-semibold transition",
                              isLight
                                ? "border-slate-200 bg-white text-slate-700 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600"
                                : "border-slate-700 bg-slate-900 text-slate-200 hover:border-rose-400/40 hover:bg-rose-500/10 hover:text-rose-100",
                            ].join(" ")}
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className={["rounded-3xl p-4", surfaceCard].join(" ")}>
            <h2
              className={
                isLight
                  ? "mb-3 px-2 text-lg font-semibold text-slate-900"
                  : "mb-3 px-2 text-lg font-semibold text-white"
              }
            >
              Triggered Now
            </h2>
            {triggeredAlerts.length === 0 ? (
              <p
                className={[
                  "rounded-2xl p-4 text-sm",
                  softPanel,
                  mutedText,
                ].join(" ")}
              >
                No triggers at the moment.
              </p>
            ) : (
              <div className="space-y-2">
                {triggeredAlerts.map((trigger) => {
                  const coin = coins.find(
                    (entry) => entry.id === trigger.coinId,
                  );
                  return (
                    <div
                      key={trigger.alertId}
                      className={[
                        "rounded-2xl border p-4",
                        isLight
                          ? "border-emerald-200 bg-emerald-50"
                          : "border-emerald-500/35 bg-emerald-500/10",
                      ].join(" ")}
                    >
                      <p
                        className={
                          isLight
                            ? "font-semibold text-emerald-700"
                            : "font-semibold text-emerald-100"
                        }
                      >
                        {coin?.name ?? trigger.coinId} alert hit
                      </p>
                      <p
                        className={
                          isLight
                            ? "mt-1 text-sm text-emerald-700/90"
                            : "mt-1 text-sm text-emerald-200/90"
                        }
                      >
                        Current {formatCurrency(trigger.currentPrice)} vs target{" "}
                        {formatCurrency(trigger.targetPrice)} (
                        {trigger.direction}).
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </SectionPage>
  );
}
