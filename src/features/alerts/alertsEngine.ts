import type { MarketCoin } from "../../lib/api/coingeckoClient";

const ALERTS_KEY = "crypto-tracker-alerts";

export type AlertDirection = "above" | "below";

export type PriceAlert = {
  id: string;
  coinId: string;
  direction: AlertDirection;
  targetPrice: number;
  enabled: boolean;
  createdAt: number;
};

export type TriggeredAlert = {
  alertId: string;
  coinId: string;
  direction: AlertDirection;
  targetPrice: number;
  currentPrice: number;
  triggeredAt: number;
};

export function loadAlerts(): PriceAlert[] {
  try {
    const raw = localStorage.getItem(ALERTS_KEY);
    if (!raw) {
      return [];
    }

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed
      .map((item) => {
        const direction: AlertDirection =
          item.direction === "below" ? "below" : "above";

        return {
          id: String(item.id),
          coinId: String(item.coinId),
          direction,
          targetPrice: Number(item.targetPrice),
          enabled: Boolean(item.enabled),
          createdAt: Number(item.createdAt),
        };
      })
      .filter(
        (alert) =>
          alert.coinId &&
          Number.isFinite(alert.targetPrice) &&
          alert.targetPrice > 0,
      );
  } catch {
    return [];
  }
}

export function saveAlerts(next: PriceAlert[]): void {
  localStorage.setItem(ALERTS_KEY, JSON.stringify(next));
}

export function upsertAlert(
  current: PriceAlert[],
  incoming: PriceAlert,
): PriceAlert[] {
  const index = current.findIndex((alert) => alert.id === incoming.id);
  if (index === -1) {
    return [...current, incoming];
  }

  const clone = [...current];
  clone[index] = incoming;
  return clone;
}

export function removeAlert(
  current: PriceAlert[],
  alertId: string,
): PriceAlert[] {
  return current.filter((alert) => alert.id !== alertId);
}

export function evaluateAlerts(
  alerts: PriceAlert[],
  market: MarketCoin[],
): TriggeredAlert[] {
  const priceMap = new Map(market.map((coin) => [coin.id, coin.currentPrice]));

  return alerts
    .filter((alert) => alert.enabled)
    .map((alert) => {
      const currentPrice = priceMap.get(alert.coinId);
      if (!currentPrice) {
        return null;
      }

      const hit =
        alert.direction === "above"
          ? currentPrice >= alert.targetPrice
          : currentPrice <= alert.targetPrice;

      if (!hit) {
        return null;
      }

      return {
        alertId: alert.id,
        coinId: alert.coinId,
        direction: alert.direction,
        targetPrice: alert.targetPrice,
        currentPrice,
        triggeredAt: Date.now(),
      };
    })
    .filter((trigger): trigger is TriggeredAlert => Boolean(trigger));
}
