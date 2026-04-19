import cors from "cors";
import express from "express";
import { readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const app = express();
const port = process.env.PORT ? Number(process.env.PORT) : 4000;
const __dirname = dirname(fileURLToPath(import.meta.url));
const storePath = join(__dirname, "data", "store.json");
const COINGECKO_URL = "https://api.coingecko.com/api/v3";
const COINCAP_URL = "https://api.coincap.io/v2";

app.use(cors());
app.use(express.json());

function toFiniteNumber(value, fallback = 0) {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function mapCoinGeckoMarkets(data) {
  return data.map((coin) => ({
    id: String(coin.id ?? ""),
    symbol: String(coin.symbol ?? ""),
    name: String(coin.name ?? ""),
    image: String(coin.image ?? ""),
    currentPrice: toFiniteNumber(coin.current_price),
    marketCap: toFiniteNumber(coin.market_cap),
    marketCapRank: toFiniteNumber(coin.market_cap_rank),
    priceChange24h: toFiniteNumber(coin.price_change_24h),
    priceChangePercentage24h: toFiniteNumber(coin.price_change_percentage_24h),
    totalVolume: toFiniteNumber(coin.total_volume),
  }));
}

function mapCoinCapMarkets(data) {
  return data
    .map((asset) => {
      const currentPrice = Number(asset.priceUsd);
      const changePct = Number(asset.changePercent24Hr);
      const marketCap = Number(asset.marketCapUsd);
      const totalVolume = Number(asset.volumeUsd24Hr);

      return {
        id: String(asset.id ?? ""),
        symbol: String(asset.symbol ?? "").toLowerCase(),
        name: String(asset.name ?? ""),
        image: `https://assets.coincap.io/assets/icons/${String(asset.symbol ?? "").toLowerCase()}@2x.png`,
        currentPrice,
        marketCap,
        marketCapRank: Number(asset.rank),
        priceChange24h: (currentPrice * changePct) / 100,
        priceChangePercentage24h: changePct,
        totalVolume,
      };
    })
    .filter(
      (coin) =>
        coin.id &&
        Number.isFinite(coin.currentPrice) &&
        Number.isFinite(coin.marketCap) &&
        Number.isFinite(coin.priceChangePercentage24h),
    );
}

app.get("/api/market", async (req, res) => {
  const currency =
    typeof req.query.currency === "string" ? req.query.currency : "usd";
  const page = Math.max(Number(req.query.page) || 1, 1);
  const perPage = Math.min(Math.max(Number(req.query.perPage) || 60, 1), 250);

  try {
    const params = new URLSearchParams({
      vs_currency: currency,
      order: "market_cap_desc",
      per_page: String(perPage),
      page: String(page),
      sparkline: "false",
      locale: "en",
    });

    const response = await fetch(
      `${COINGECKO_URL}/coins/markets?${params.toString()}`,
    );
    if (response.ok) {
      const data = await response.json();
      const mapped = mapCoinGeckoMarkets(Array.isArray(data) ? data : []);
      if (mapped.length > 0) {
        res.json({ source: "coingecko", coins: mapped });
        return;
      }
    }
  } catch {
    // Fall through to CoinCap.
  }

  try {
    const offset = Math.max((page - 1) * perPage, 0);
    const response = await fetch(
      `${COINCAP_URL}/assets?limit=${perPage}&offset=${offset}`,
    );

    if (response.ok) {
      const payload = await response.json();
      const mapped = mapCoinCapMarkets(
        Array.isArray(payload?.data) ? payload.data : [],
      );
      if (mapped.length > 0) {
        res.json({ source: "coincap", coins: mapped });
        return;
      }
    }
  } catch {
    // Fall through to error response.
  }

  res.status(502).json({
    message: "Unable to fetch live market data from upstream providers.",
    coins: [],
  });
});

async function readStore() {
  try {
    const raw = await readFile(storePath, "utf-8");
    const parsed = JSON.parse(raw);
    return {
      watchlist: Array.isArray(parsed.watchlist) ? parsed.watchlist : [],
      portfolio: Array.isArray(parsed.portfolio) ? parsed.portfolio : [],
      alerts: Array.isArray(parsed.alerts) ? parsed.alerts : [],
    };
  } catch {
    return { watchlist: [], portfolio: [], alerts: [] };
  }
}

async function writeStore(next) {
  await writeFile(storePath, JSON.stringify(next, null, 2), "utf-8");
}

app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

app.get("/api/watchlist", async (_req, res) => {
  const store = await readStore();
  res.json({ watchlist: store.watchlist });
});

app.put("/api/watchlist", async (req, res) => {
  const store = await readStore();
  const watchlist = Array.isArray(req.body?.watchlist)
    ? req.body.watchlist.filter((item) => typeof item === "string")
    : [];

  const next = { ...store, watchlist };
  await writeStore(next);
  res.json({ watchlist });
});

app.get("/api/portfolio", async (_req, res) => {
  const store = await readStore();
  res.json({ portfolio: store.portfolio });
});

app.put("/api/portfolio", async (req, res) => {
  const store = await readStore();
  const portfolio = Array.isArray(req.body?.portfolio)
    ? req.body.portfolio
    : [];

  const sanitized = portfolio
    .map((item) => ({
      coinId: typeof item.coinId === "string" ? item.coinId : "",
      amount: Number(item.amount),
      avgBuyPrice:
        item.avgBuyPrice === undefined || item.avgBuyPrice === null
          ? undefined
          : Number(item.avgBuyPrice),
    }))
    .filter(
      (item) => item.coinId && Number.isFinite(item.amount) && item.amount > 0,
    );

  const next = { ...store, portfolio: sanitized };
  await writeStore(next);
  res.json({ portfolio: sanitized });
});

app.get("/api/alerts", async (_req, res) => {
  const store = await readStore();
  res.json({ alerts: store.alerts });
});

app.put("/api/alerts", async (req, res) => {
  const store = await readStore();
  const alerts = Array.isArray(req.body?.alerts) ? req.body.alerts : [];

  const sanitized = alerts
    .map((item) => ({
      id: String(item.id ?? ""),
      coinId: String(item.coinId ?? ""),
      direction: item.direction === "below" ? "below" : "above",
      targetPrice: Number(item.targetPrice),
      enabled: Boolean(item.enabled),
      createdAt: Number(item.createdAt),
    }))
    .filter(
      (item) =>
        item.id &&
        item.coinId &&
        Number.isFinite(item.targetPrice) &&
        item.targetPrice > 0,
    );

  const next = { ...store, alerts: sanitized };
  await writeStore(next);
  res.json({ alerts: sanitized });
});

app.listen(port, () => {
  console.log(`Crypto Tracker API running on http://localhost:${port}`);
});
