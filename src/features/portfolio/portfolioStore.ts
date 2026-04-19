import type { MarketCoin } from "../../lib/api/coingeckoClient";

const PORTFOLIO_KEY = "crypto-tracker-portfolio";

export type Holding = {
  coinId: string;
  amount: number;
  avgBuyPrice?: number;
};

export type HoldingSummary = Holding & {
  currentPrice: number;
  currentValue: number;
  costBasis: number;
  pnl: number;
  pnlPct: number;
};

export function loadPortfolio(): Holding[] {
  try {
    const raw = localStorage.getItem(PORTFOLIO_KEY);
    if (!raw) {
      return [];
    }

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed
      .map((item) => ({
        coinId: typeof item.coinId === "string" ? item.coinId : "",
        amount: Number(item.amount),
        avgBuyPrice:
          item.avgBuyPrice === undefined || item.avgBuyPrice === null
            ? undefined
            : Number(item.avgBuyPrice),
      }))
      .filter(
        (item) =>
          item.coinId && Number.isFinite(item.amount) && item.amount > 0,
      );
  } catch {
    return [];
  }
}

export function savePortfolio(next: Holding[]): void {
  localStorage.setItem(PORTFOLIO_KEY, JSON.stringify(next));
}

export function upsertHolding(
  current: Holding[],
  incoming: Holding,
): Holding[] {
  const index = current.findIndex(
    (holding) => holding.coinId === incoming.coinId,
  );
  if (index === -1) {
    return [...current, incoming];
  }

  const clone = [...current];
  clone[index] = incoming;
  return clone;
}

export function removeHolding(current: Holding[], coinId: string): Holding[] {
  return current.filter((holding) => holding.coinId !== coinId);
}

export function summarizePortfolio(
  holdings: Holding[],
  market: MarketCoin[],
): {
  rows: HoldingSummary[];
  totalValue: number;
  totalCost: number;
  totalPnl: number;
} {
  const priceMap = new Map(market.map((coin) => [coin.id, coin.currentPrice]));

  const rows = holdings
    .map((holding) => {
      const currentPrice = priceMap.get(holding.coinId);
      if (!currentPrice) {
        return null;
      }

      const currentValue = currentPrice * holding.amount;
      const costBasis = (holding.avgBuyPrice ?? currentPrice) * holding.amount;
      const pnl = currentValue - costBasis;
      const pnlPct = costBasis > 0 ? (pnl / costBasis) * 100 : 0;

      return {
        ...holding,
        currentPrice,
        currentValue,
        costBasis,
        pnl,
        pnlPct,
      };
    })
    .filter((row): row is HoldingSummary => Boolean(row));

  const totalValue = rows.reduce((sum, row) => sum + row.currentValue, 0);
  const totalCost = rows.reduce((sum, row) => sum + row.costBasis, 0);
  const totalPnl = totalValue - totalCost;

  return { rows, totalValue, totalCost, totalPnl };
}
