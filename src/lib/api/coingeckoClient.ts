export type MarketCoin = {
  id: string;
  symbol: string;
  name: string;
  image: string;
  currentPrice: number;
  marketCap: number;
  marketCapRank: number;
  priceChange24h: number;
  priceChangePercentage24h: number;
  totalVolume: number;
};

export type ChartPoint = {
  timestamp: number;
  price: number;
};

type CoinGeckoMarketResponse = {
  id: string;
  symbol: string;
  name: string;
  image: string;
  current_price: number | null;
  market_cap: number | null;
  market_cap_rank: number | null;
  price_change_24h: number | null;
  price_change_percentage_24h: number | null;
  total_volume: number | null;
};

type CoinCapAssetResponse = {
  id: string;
  rank: string;
  symbol: string;
  name: string;
  marketCapUsd: string;
  priceUsd: string;
  changePercent24Hr: string;
  volumeUsd24Hr: string;
};

const BASE_URL = "https://api.coingecko.com/api/v3";
const COINCAP_URL = "https://api.coincap.io/v2";
const API_BASE_URL =
  (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(
    /\/$/,
    "",
  ) || "http://localhost:4000";

const STATIC_FALLBACK_MARKETS: MarketCoin[] = [
  {
    id: "bitcoin",
    symbol: "btc",
    name: "Bitcoin",
    image: "https://assets.coincap.io/assets/icons/btc@2x.png",
    currentPrice: 65000,
    marketCap: 1270000000000,
    marketCapRank: 1,
    priceChange24h: 650,
    priceChangePercentage24h: 1.01,
    totalVolume: 34000000000,
  },
  {
    id: "ethereum",
    symbol: "eth",
    name: "Ethereum",
    image: "https://assets.coincap.io/assets/icons/eth@2x.png",
    currentPrice: 3200,
    marketCap: 390000000000,
    marketCapRank: 2,
    priceChange24h: -38,
    priceChangePercentage24h: -1.17,
    totalVolume: 18000000000,
  },
  {
    id: "tether",
    symbol: "usdt",
    name: "Tether",
    image: "https://assets.coincap.io/assets/icons/usdt@2x.png",
    currentPrice: 1,
    marketCap: 108000000000,
    marketCapRank: 3,
    priceChange24h: 0,
    priceChangePercentage24h: 0.01,
    totalVolume: 64000000000,
  },
  {
    id: "binancecoin",
    symbol: "bnb",
    name: "BNB",
    image: "https://assets.coincap.io/assets/icons/bnb@2x.png",
    currentPrice: 590,
    marketCap: 86000000000,
    marketCapRank: 4,
    priceChange24h: 6,
    priceChangePercentage24h: 1.03,
    totalVolume: 1700000000,
  },
  {
    id: "solana",
    symbol: "sol",
    name: "Solana",
    image: "https://assets.coincap.io/assets/icons/sol@2x.png",
    currentPrice: 145,
    marketCap: 67000000000,
    marketCapRank: 5,
    priceChange24h: 3.2,
    priceChangePercentage24h: 2.26,
    totalVolume: 3500000000,
  },
  {
    id: "ripple",
    symbol: "xrp",
    name: "XRP",
    image: "https://assets.coincap.io/assets/icons/xrp@2x.png",
    currentPrice: 0.56,
    marketCap: 31000000000,
    marketCapRank: 6,
    priceChange24h: -0.01,
    priceChangePercentage24h: -1.76,
    totalVolume: 1300000000,
  },
  {
    id: "usd-coin",
    symbol: "usdc",
    name: "USDC",
    image: "https://assets.coincap.io/assets/icons/usdc@2x.png",
    currentPrice: 1,
    marketCap: 29000000000,
    marketCapRank: 7,
    priceChange24h: 0,
    priceChangePercentage24h: 0,
    totalVolume: 7200000000,
  },
  {
    id: "dogecoin",
    symbol: "doge",
    name: "Dogecoin",
    image: "https://assets.coincap.io/assets/icons/doge@2x.png",
    currentPrice: 0.16,
    marketCap: 23000000000,
    marketCapRank: 8,
    priceChange24h: 0.003,
    priceChangePercentage24h: 1.91,
    totalVolume: 1200000000,
  },
  {
    id: "cardano",
    symbol: "ada",
    name: "Cardano",
    image: "https://assets.coincap.io/assets/icons/ada@2x.png",
    currentPrice: 0.47,
    marketCap: 17000000000,
    marketCapRank: 9,
    priceChange24h: -0.006,
    priceChangePercentage24h: -1.27,
    totalVolume: 620000000,
  },
  {
    id: "tron",
    symbol: "trx",
    name: "TRON",
    image: "https://assets.coincap.io/assets/icons/trx@2x.png",
    currentPrice: 0.12,
    marketCap: 10500000000,
    marketCapRank: 10,
    priceChange24h: 0.002,
    priceChangePercentage24h: 1.69,
    totalVolume: 430000000,
  },
];

const EXTRA_FALLBACK_COINS: Array<{
  id: string;
  symbol: string;
  name: string;
}> = [
  { id: "polkadot", symbol: "dot", name: "Polkadot" },
  { id: "chainlink", symbol: "link", name: "Chainlink" },
  { id: "avalanche", symbol: "avax", name: "Avalanche" },
  { id: "shiba-inu", symbol: "shib", name: "Shiba Inu" },
  { id: "litecoin", symbol: "ltc", name: "Litecoin" },
  { id: "bitcoin-cash", symbol: "bch", name: "Bitcoin Cash" },
  { id: "near-protocol", symbol: "near", name: "NEAR Protocol" },
  { id: "uniswap", symbol: "uni", name: "Uniswap" },
  { id: "internet-computer", symbol: "icp", name: "Internet Computer" },
  { id: "aptos", symbol: "apt", name: "Aptos" },
  { id: "stellar", symbol: "xlm", name: "Stellar" },
  { id: "hedera-hashgraph", symbol: "hbar", name: "Hedera" },
  { id: "filecoin", symbol: "fil", name: "Filecoin" },
  { id: "arbitrum", symbol: "arb", name: "Arbitrum" },
  { id: "optimism", symbol: "op", name: "Optimism" },
  { id: "vechain", symbol: "vet", name: "VeChain" },
  { id: "maker", symbol: "mkr", name: "Maker" },
  { id: "injective-protocol", symbol: "inj", name: "Injective" },
  { id: "the-graph", symbol: "grt", name: "The Graph" },
  { id: "render-token", symbol: "rndr", name: "Render" },
  { id: "algorand", symbol: "algo", name: "Algorand" },
  { id: "tezos", symbol: "xtz", name: "Tezos" },
  { id: "fantom", symbol: "ftm", name: "Fantom" },
  { id: "theta-token", symbol: "theta", name: "Theta" },
  { id: "lido-dao", symbol: "ldo", name: "Lido DAO" },
  { id: "immutable-x", symbol: "imx", name: "Immutable" },
  { id: "sei-network", symbol: "sei", name: "Sei" },
  { id: "worldcoin-wld", symbol: "wld", name: "Worldcoin" },
  { id: "rocket-pool", symbol: "rpl", name: "Rocket Pool" },
  { id: "aave", symbol: "aave", name: "Aave" },
  { id: "curve-dao-token", symbol: "crv", name: "Curve DAO" },
  { id: "pancakeswap-token", symbol: "cake", name: "PancakeSwap" },
  { id: "compound-governance-token", symbol: "comp", name: "Compound" },
  { id: "sui", symbol: "sui", name: "Sui" },
  { id: "kaspa", symbol: "kas", name: "Kaspa" },
  { id: "mantle", symbol: "mnt", name: "Mantle" },
  { id: "celestia", symbol: "tia", name: "Celestia" },
  { id: "bonk", symbol: "bonk", name: "Bonk" },
  { id: "pepe", symbol: "pepe", name: "Pepe" },
  { id: "beam", symbol: "beam", name: "Beam" },
  { id: "flow", symbol: "flow", name: "Flow" },
  { id: "eos", symbol: "eos", name: "EOS" },
  { id: "gala", symbol: "gala", name: "Gala" },
  { id: "sandbox", symbol: "sand", name: "The Sandbox" },
  { id: "decentraland", symbol: "mana", name: "Decentraland" },
  { id: "chiliz", symbol: "chz", name: "Chiliz" },
  { id: "kava", symbol: "kava", name: "Kava" },
  { id: "mina-protocol", symbol: "mina", name: "Mina" },
  { id: "quant-network", symbol: "qnt", name: "Quant" },
  { id: "axie-infinity", symbol: "axs", name: "Axie Infinity" },
];

function buildExtendedFallbackMarkets(totalCount: number): MarketCoin[] {
  const result = [...STATIC_FALLBACK_MARKETS];

  for (let index = 0; result.length < totalCount; index += 1) {
    const extra = EXTRA_FALLBACK_COINS[index % EXTRA_FALLBACK_COINS.length];
    const rank = result.length + 1;
    const marketCap = Math.max(
      10_000_000_000 - rank * 120_000_000,
      600_000_000,
    );
    const currentPrice =
      Math.max(marketCap / 85_000_000_000, 0.00012) *
      (1 + ((index % 7) - 3) * 0.035);
    const pct = ((index % 9) - 4) * 0.74 + (index % 2 === 0 ? 0.33 : -0.21);

    result.push({
      id: `${extra.id}-${Math.floor(index / EXTRA_FALLBACK_COINS.length) + 1}`,
      symbol: extra.symbol,
      name: extra.name,
      image: `https://assets.coincap.io/assets/icons/${extra.symbol}@2x.png`,
      currentPrice,
      marketCap,
      marketCapRank: rank,
      priceChange24h: (currentPrice * pct) / 100,
      priceChangePercentage24h: pct,
      totalVolume: Math.max(marketCap * 0.055, 24_000_000),
    });
  }

  return result;
}

async function request<T>(path: string): Promise<T> {
  const response = await fetch(`${BASE_URL}${path}`);

  if (!response.ok) {
    const message = await response.text();
    throw new Error(
      `CoinGecko request failed (${response.status}): ${message}`,
    );
  }

  return (await response.json()) as T;
}

async function requestByUrl<T>(url: string): Promise<T> {
  const response = await fetch(url);

  if (!response.ok) {
    const message = await response.text();
    throw new Error(`Request failed (${response.status}): ${message}`);
  }

  return (await response.json()) as T;
}

function mapCoinGeckoMarkets(data: CoinGeckoMarketResponse[]): MarketCoin[] {
  const toFiniteNumber = (value: number | null | undefined, fallback = 0) =>
    typeof value === "number" && Number.isFinite(value) ? value : fallback;

  return data.map((coin) => ({
    id: coin.id,
    symbol: coin.symbol,
    name: coin.name,
    image: coin.image,
    currentPrice: toFiniteNumber(coin.current_price),
    marketCap: toFiniteNumber(coin.market_cap),
    marketCapRank: toFiniteNumber(coin.market_cap_rank),
    priceChange24h: toFiniteNumber(coin.price_change_24h),
    priceChangePercentage24h: toFiniteNumber(coin.price_change_percentage_24h),
    totalVolume: toFiniteNumber(coin.total_volume),
  }));
}

function mapCoinCapMarkets(data: CoinCapAssetResponse[]): MarketCoin[] {
  return data
    .map((asset) => {
      const currentPrice = Number(asset.priceUsd);
      const changePct = Number(asset.changePercent24Hr);
      const marketCap = Number(asset.marketCapUsd);
      const totalVolume = Number(asset.volumeUsd24Hr);

      return {
        id: asset.id,
        symbol: asset.symbol.toLowerCase(),
        name: asset.name,
        image: `https://assets.coincap.io/assets/icons/${asset.symbol.toLowerCase()}@2x.png`,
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
        Number.isFinite(coin.currentPrice) &&
        Number.isFinite(coin.marketCap) &&
        Number.isFinite(coin.priceChangePercentage24h),
    );
}

export async function fetchMarkets(
  currency = "usd",
  page = 1,
  perPage = 50,
): Promise<MarketCoin[]> {
  try {
    const params = new URLSearchParams({
      currency,
      page: String(page),
      perPage: String(perPage),
    });

    const data = await requestByUrl<{ coins: MarketCoin[] }>(
      `${API_BASE_URL}/api/market?${params.toString()}`,
    );

    if (Array.isArray(data.coins) && data.coins.length > 0) {
      return data.coins;
    }
  } catch {
    // Fall through to direct provider calls.
  }

  try {
    const params = new URLSearchParams({
      vs_currency: currency,
      order: "market_cap_desc",
      per_page: String(perPage),
      page: String(page),
      sparkline: "false",
      locale: "en",
    });

    const data = await request<CoinGeckoMarketResponse[]>(
      `/coins/markets?${params.toString()}`,
    );

    const mapped = mapCoinGeckoMarkets(data);
    if (mapped.length > 0) {
      return mapped;
    }
  } catch {
    // Fall through to alternate provider.
  }

  try {
    const offset = Math.max((page - 1) * perPage, 0);
    const data = await requestByUrl<{ data: CoinCapAssetResponse[] }>(
      `${COINCAP_URL}/assets?limit=${perPage}&offset=${offset}`,
    );

    const mapped = mapCoinCapMarkets(data.data);
    if (mapped.length > 0) {
      return mapped;
    }
  } catch {
    // Fall through to static backup list.
  }

  const start = Math.max((page - 1) * perPage, 0);
  const end = start + perPage;
  const fallbackList = buildExtendedFallbackMarkets(Math.max(end, 60));
  return fallbackList.slice(start, end);
}

export async function fetchCoinChart(
  coinId: string,
  days: 1 | 7 = 7,
  currency = "usd",
): Promise<ChartPoint[]> {
  const params = new URLSearchParams({
    vs_currency: currency,
    days: String(days),
    precision: "2",
  });

  const data = await request<{ prices: [number, number][] }>(
    `/coins/${coinId}/market_chart?${params.toString()}`,
  );

  return data.prices.map(([timestamp, price]) => ({ timestamp, price }));
}
