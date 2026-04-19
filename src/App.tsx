import { useEffect, useMemo, useState } from "react";
import { BrowserRouter, NavLink, Navigate, Route, Routes } from "react-router-dom";
import {
  evaluateAlerts,
  loadAlerts,
  removeAlert,
  saveAlerts,
  type AlertDirection,
  type PriceAlert,
  type TriggeredAlert,
} from "./features/alerts/alertsEngine";
import {
  loadPortfolio,
  removeHolding,
  savePortfolio,
  summarizePortfolio,
  upsertHolding,
  type Holding,
} from "./features/portfolio/portfolioStore";
import { loadWatchlist, saveWatchlist, toggleWatchlistCoin } from "./features/watchlist/watchlistStore";
import { fetchCoinChart, fetchMarkets, type ChartPoint, type MarketCoin } from "./lib/api/coingeckoClient";
import {
  fetchBackendAlerts,
  fetchBackendPortfolio,
  fetchBackendWatchlist,
  saveBackendAlerts,
  saveBackendPortfolio,
  saveBackendWatchlist,
} from "./lib/api/backendClient";
import "./App.css";

const REFRESH_MS = 60_000;
const THEME_KEY = "crypto-tracker-theme";
const MARKET_PAGE_SIZE = 12;

type ThemeMode = "light" | "dark";
type SortField = "marketCapRank" | "currentPrice" | "marketCap" | "priceChangePercentage24h";
type SortDirection = "asc" | "desc";

const currencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 2,
});

const compactFormatter = new Intl.NumberFormat("en-US", {
  notation: "compact",
  compactDisplay: "short",
  maximumFractionDigits: 2,
});

const amountFormatter = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 6,
});

type IconProps = { className?: string };

function formatPercent(value: number | null | undefined): string {
  const safeValue = typeof value === "number" && Number.isFinite(value) ? value : 0;
  const sign = safeValue > 0 ? "+" : "";
  return `${sign}${safeValue.toFixed(2)}%`;
}

function formatMoney(value: number | null | undefined): string {
  const safeValue = typeof value === "number" && Number.isFinite(value) ? value : 0;
  if (Math.abs(safeValue) >= 1_000_000) {
    return `${safeValue < 0 ? "-" : ""}${currencyFormatter.format(Math.abs(safeValue))}`;
  }
  return currencyFormatter.format(safeValue);
}

function MenuIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path d="M4 7h16M4 12h16M4 17h16" />
    </svg>
  );
}

function DashboardIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path d="M4 13.5V20h6v-6.5H4Zm10 0V20h6v-6.5h-6ZM4 4h6v6.5H4V4Zm10 0h6v10.5h-6V4Z" />
    </svg>
  );
}

function PortfolioIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path d="M5 7h14v12H5zM9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7" />
    </svg>
  );
}

function WatchlistIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path d="m12 17.3-5.9 3.2 1.3-6.6L2.4 9.1l6.7-.8L12 2.2l2.9 6.1 6.7.8-5 4.8 1.3 6.6z" />
    </svg>
  );
}

function AlertsIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path d="M12 3a6 6 0 0 0-6 6v3.2c0 .8-.3 1.5-.8 2.1L4 16h16l-1.2-1.7c-.5-.6-.8-1.3-.8-2.1V9a6 6 0 0 0-6-6Zm0 18a2.5 2.5 0 0 0 2.4-1.8H9.6A2.5 2.5 0 0 0 12 21Z" />
    </svg>
  );
}

function OverviewIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path d="M4 19h16M5 15.5l4-4 3 3 6-7" />
    </svg>
  );
}

function TrendingIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path d="m4 16 5-5 4 4 6-8" />
      <path d="M14 7h5v5" />
    </svg>
  );
}

function NewsIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path d="M5 4h12v16H5zM17 7h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2" />
      <path d="M8 8h6M8 12h6M8 16h4" />
    </svg>
  );
}

function CogIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path d="M10.2 4.8h3.6l.7 2.2a8.2 8.2 0 0 1 1.7 1l2.3-.4 1.8 3.1-1.5 1.7a8.1 8.1 0 0 1 0 2l1.5 1.7-1.8 3.1-2.3-.4a8.2 8.2 0 0 1-1.7 1l-.7 2.2h-3.6l-.7-2.2a8.2 8.2 0 0 1-1.7-1l-2.3.4-1.8-3.1 1.5-1.7a8.1 8.1 0 0 1 0-2L3.7 10.7l1.8-3.1 2.3.4a8.2 8.2 0 0 1 1.7-1l.7-2.2Z" />
      <circle cx="12" cy="12" r="2.7" />
    </svg>
  );
}

function LogoIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path d="M12 2 4 7v10l8 5 8-5V7l-8-5Z" />
      <path d="M8 10h8M8 14h8" />
    </svg>
  );
}

function LineChart({ points }: { points: ChartPoint[] }) {
  if (points.length === 0) return <p className="muted">No chart data yet.</p>;

  const width = 560;
  const height = 220;
  const padding = 20;
  const prices = points.map((point) => point.price);
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  const range = max - min || 1;

  const polyline = points
    .map((point, index) => {
      const x = padding + (index / Math.max(points.length - 1, 1)) * (width - padding * 2);
      const y = height - padding - ((point.price - min) / range) * (height - padding * 2);
      return `${x},${y}`;
    })
    .join(" ");

  const strokeClass = points[points.length - 1].price >= points[0].price ? "line-up" : "line-down";

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="price-chart" role="img" aria-label="Price chart">
      <polyline points={polyline} className={`price-line ${strokeClass}`} />
    </svg>
  );
}

type SidebarProps = {
  collapsed: boolean;
  onToggle: () => void;
  themeMode: ThemeMode;
  onThemeToggle: () => void;
};

function Sidebar({ collapsed, onToggle, themeMode, onThemeToggle }: SidebarProps) {
  const links = [
    { to: "/", label: "Dashboard", icon: DashboardIcon, end: true },
    { to: "/portfolio", label: "Portfolio", icon: PortfolioIcon },
    { to: "/watchlist", label: "Watchlist", icon: WatchlistIcon },
    { to: "/alerts", label: "Alerts", icon: AlertsIcon },
  ];

  const marketLinks = [
    { to: "/overview", label: "Market Overview", shortLabel: "Overview", icon: OverviewIcon },
    { to: "/trending", label: "Trending Coins", shortLabel: "Trending", icon: TrendingIcon },
    { to: "/news", label: "News", shortLabel: "News", icon: NewsIcon },
  ];

  return (
    <aside className={`sidebar ${collapsed ? "sidebar-collapsed" : "sidebar-expanded"}`}>
      <div className="sidebar-top">
        <button
          type="button"
          className="sidebar-brand"
          onClick={onToggle}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          <LogoIcon className="sidebar-brand-icon" />
        </button>

        <button
          type="button"
          className="sidebar-toggle"
          onClick={onToggle}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          <MenuIcon className="sidebar-toggle-icon" />
        </button>
      </div>

      <nav className="sidebar-group" aria-label="Main navigation">
        <p className="sidebar-group-label">Main</p>
        {links.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              title={item.label}
              className={({ isActive }) => `sidebar-link ${isActive ? "active" : ""}`}
            >
              <Icon className="sidebar-link-icon" />
              <span className="sidebar-link-label">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <nav className="sidebar-group" aria-label="Market navigation">
        <p className="sidebar-group-label">Market</p>
        {marketLinks.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              title={item.label}
              className={({ isActive }) => `sidebar-link ${isActive ? "active" : ""}`}
            >
              <Icon className="sidebar-link-icon" />
              <span className="sidebar-link-label">{item.shortLabel}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="sidebar-spacer" />

      <div className="sidebar-footer">
        <button type="button" className="sidebar-settings" onClick={onThemeToggle} title="Toggle theme">
          <CogIcon className="sidebar-link-icon" />
          <span className="sidebar-link-label">Settings</span>
          <span className="theme-indicator">{themeMode === "dark" ? "Dark" : "Light"}</span>
        </button>

        <div className="sidebar-profile">
          <div className="profile-avatar-small">S</div>
          <div className="profile-info">
            <p className="profile-name">Suraj</p>
            <p className="profile-role">Crypto Builder</p>
          </div>
        </div>
      </div>
    </aside>
  );
}

function App() {
  const [market, setMarket] = useState<MarketCoin[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [onlyWatchlist, setOnlyWatchlist] = useState(false);
  const [sortField, setSortField] = useState<SortField>("marketCapRank");
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc");
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem(THEME_KEY);
    return saved === "dark" ? "dark" : "light";
  });

  const [watchlist, setWatchlist] = useState<Set<string>>(() => loadWatchlist());
  const [portfolio, setPortfolio] = useState<Holding[]>(() => loadPortfolio());
  const [alerts, setAlerts] = useState<PriceAlert[]>(() => loadAlerts());
  const [triggeredAlerts, setTriggeredAlerts] = useState<TriggeredAlert[]>([]);

  const [selectedCoinId, setSelectedCoinId] = useState<string>("bitcoin");
  const [chartDays, setChartDays] = useState<1 | 7>(7);
  const [chartPoints, setChartPoints] = useState<ChartPoint[]>([]);
  const [chartLoading, setChartLoading] = useState(false);

  const [holdingCoin, setHoldingCoin] = useState("bitcoin");
  const [holdingAmount, setHoldingAmount] = useState("");
  const [holdingAvgBuy, setHoldingAvgBuy] = useState("");

  const [alertCoin, setAlertCoin] = useState("bitcoin");
  const [alertDirection, setAlertDirection] = useState<AlertDirection>("above");
  const [alertTarget, setAlertTarget] = useState("");

  const [notificationEnabled, setNotificationEnabled] = useState(
    typeof Notification !== "undefined" && Notification.permission === "granted",
  );
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [marketPage, setMarketPage] = useState(1);

  useEffect(() => {
    let mounted = true;

    const syncFromBackend = async () => {
      try {
        const [remoteWatchlist, remotePortfolio, remoteAlerts] = await Promise.all([
          fetchBackendWatchlist(),
          fetchBackendPortfolio(),
          fetchBackendAlerts(),
        ]);

        if (!mounted) return;

        setWatchlist(new Set(remoteWatchlist));
        setPortfolio(remotePortfolio);
        setAlerts(remoteAlerts);
      } catch {
        // Keep local persisted state when backend is unavailable.
      }
    };

    void syncFromBackend();

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", themeMode);
    localStorage.setItem(THEME_KEY, themeMode);
  }, [themeMode]);

  useEffect(() => {
    saveWatchlist(watchlist);
    void saveBackendWatchlist(Array.from(watchlist)).catch(() => {
      // Keep UI responsive when backend is offline.
    });
  }, [watchlist]);

  useEffect(() => {
    savePortfolio(portfolio);
    void saveBackendPortfolio(portfolio).catch(() => {
      // Keep UI responsive when backend is offline.
    });
  }, [portfolio]);

  useEffect(() => {
    saveAlerts(alerts);
    void saveBackendAlerts(alerts).catch(() => {
      // Keep UI responsive when backend is offline.
    });
  }, [alerts]);

  useEffect(() => {
    let mounted = true;

    const loadMarket = async () => {
      try {
        setError(null);
        setLoading(true);
        const coins = await fetchMarkets("usd", 1, 60);
        if (!mounted) return;

        setMarket(coins);
        setSelectedCoinId((current) => (coins.some((coin) => coin.id === current) ? current : (coins[0]?.id ?? "bitcoin")));
        setHoldingCoin((current) => (coins.some((coin) => coin.id === current) ? current : (coins[0]?.id ?? "bitcoin")));
        setAlertCoin((current) => (coins.some((coin) => coin.id === current) ? current : (coins[0]?.id ?? "bitcoin")));
      } catch (marketError) {
        if (!mounted) return;

        setError(marketError instanceof Error ? marketError.message : "Failed to load market data.");
      } finally {
        if (mounted) setLoading(false);
      }
    };

    void loadMarket();
    const interval = setInterval(() => {
      void loadMarket();
    }, REFRESH_MS);

    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    if (!selectedCoinId) return;

    let mounted = true;
    const loadChart = async () => {
      try {
        setChartLoading(true);
        const points = await fetchCoinChart(selectedCoinId, chartDays);
        if (mounted) setChartPoints(points);
      } catch {
        if (mounted) setChartPoints([]);
      } finally {
        if (mounted) setChartLoading(false);
      }
    };

    void loadChart();
    return () => {
      mounted = false;
    };
  }, [selectedCoinId, chartDays]);

  useEffect(() => {
    if (market.length === 0 || alerts.length === 0) return;

    const hits = evaluateAlerts(alerts, market);
    if (hits.length === 0) return;

    const hitIds = new Set(hits.map((hit) => hit.alertId));
    setAlerts((current) => current.map((alert) => (hitIds.has(alert.id) ? { ...alert, enabled: false } : alert)));
    setTriggeredAlerts((current) => [...hits, ...current].slice(0, 12));

    if (notificationEnabled && typeof Notification !== "undefined") {
      hits.forEach((hit) => {
        const coin = market.find((item) => item.id === hit.coinId);
        const title = `${coin?.name ?? hit.coinId} alert hit`;
        const body = `${hit.direction === "above" ? "Above" : "Below"} ${formatMoney(hit.targetPrice)} (now ${formatMoney(hit.currentPrice)})`;
        try {
          new Notification(title, { body });
        } catch (notificationError) {
          console.warn("Notification failed", notificationError);
          setNotificationEnabled(false);
        }
      });
    }
  }, [alerts, market, notificationEnabled]);

  const selectedCoin = useMemo(() => market.find((coin) => coin.id === selectedCoinId) ?? null, [market, selectedCoinId]);

  const filteredCoins = useMemo(() => {
    const lowered = query.trim().toLowerCase();
    return market.filter((coin) => {
      const matchesQuery =
        lowered.length === 0 ||
        coin.name.toLowerCase().includes(lowered) ||
        coin.symbol.toLowerCase().includes(lowered);
      const matchesWatchlist = !onlyWatchlist || watchlist.has(coin.id);
      return matchesQuery && matchesWatchlist;
    });
  }, [market, query, onlyWatchlist, watchlist]);

  const sortedCoins = useMemo(() => {
    const list = [...filteredCoins];
    const multiplier = sortDirection === "asc" ? 1 : -1;
    list.sort((a, b) => {
      const aValue = a[sortField] ?? 0;
      const bValue = b[sortField] ?? 0;
      return (Number(aValue) - Number(bValue)) * multiplier;
    });
    return list;
  }, [filteredCoins, sortDirection, sortField]);

  const totalMarketPages = Math.max(1, Math.ceil(sortedCoins.length / MARKET_PAGE_SIZE));

  useEffect(() => {
    setMarketPage(1);
  }, [query, onlyWatchlist, sortField, sortDirection]);

  useEffect(() => {
    if (marketPage > totalMarketPages) setMarketPage(totalMarketPages);
  }, [marketPage, totalMarketPages]);

  const pagedCoins = useMemo(() => {
    const start = (marketPage - 1) * MARKET_PAGE_SIZE;
    return sortedCoins.slice(start, start + MARKET_PAGE_SIZE);
  }, [marketPage, sortedCoins]);

  const pageStart = sortedCoins.length === 0 ? 0 : (marketPage - 1) * MARKET_PAGE_SIZE + 1;
  const pageEnd = Math.min(marketPage * MARKET_PAGE_SIZE, sortedCoins.length);

  const portfolioSummary = useMemo(() => summarizePortfolio(portfolio, market), [portfolio, market]);

  const watchlistCoins = useMemo(() => market.filter((coin) => watchlist.has(coin.id)), [market, watchlist]);

  const topMovers = useMemo(() => [...market].sort((a, b) => (b.priceChangePercentage24h ?? 0) - (a.priceChangePercentage24h ?? 0)).slice(0, 12), [market]);
  const topLosers = useMemo(() => [...market].sort((a, b) => (a.priceChangePercentage24h ?? 0) - (b.priceChangePercentage24h ?? 0)).slice(0, 12), [market]);

  const requestNotifications = async () => {
    if (typeof Notification === "undefined") return;
    const permission = await Notification.requestPermission();
    setNotificationEnabled(permission === "granted");
  };

  const addHolding = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const amount = Number(holdingAmount);
    const avgBuyValue = holdingAvgBuy.trim().length ? Number(holdingAvgBuy) : undefined;
    if (!Number.isFinite(amount) || amount <= 0) return;

    const next = upsertHolding(portfolio, {
      coinId: holdingCoin,
      amount,
      avgBuyPrice: avgBuyValue && Number.isFinite(avgBuyValue) ? avgBuyValue : undefined,
    });
    setPortfolio(next);
    setHoldingAmount("");
    setHoldingAvgBuy("");
  };

  const addAlert = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const target = Number(alertTarget);
    if (!Number.isFinite(target) || target <= 0) return;

    const nextAlert: PriceAlert = {
      id: `${alertCoin}-${Date.now()}`,
      coinId: alertCoin,
      direction: alertDirection,
      targetPrice: target,
      enabled: true,
      createdAt: Date.now(),
    };

    setAlerts((current) => [nextAlert, ...current]);
    setAlertTarget("");
  };

  const MarketTable = ({ rows }: { rows: MarketCoin[] }) => (
    <div className="market-table-wrap">
      <table className="market-table">
        <thead>
          <tr>
            <th>Rank</th>
            <th>Coin</th>
            <th>Price</th>
            <th>24h</th>
            <th>Market Cap</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((coin) => {
            const watching = watchlist.has(coin.id);
            return (
              <tr key={coin.id} onClick={() => setSelectedCoinId(coin.id)}>
                <td>{coin.marketCapRank}</td>
                <td>
                  <div className="coin-cell">
                    <img src={coin.image} width={20} height={20} alt="" />
                    <div>
                      <strong>{coin.name}</strong>
                      <span>{coin.symbol.toUpperCase()}</span>
                    </div>
                  </div>
                </td>
                <td>{formatMoney(coin.currentPrice)}</td>
                <td className={coin.priceChangePercentage24h >= 0 ? "up" : "down"}>{formatPercent(coin.priceChangePercentage24h)}</td>
                <td>{compactFormatter.format(coin.marketCap)}</td>
                <td>
                  <div className="action-buttons" onClick={(event) => event.stopPropagation()}>
                    <button type="button" className="ghost" onClick={() => setWatchlist((current) => toggleWatchlistCoin(current, coin.id))}>
                      {watching ? "Unwatch" : "Watch"}
                    </button>
                    <button type="button" className="ghost" onClick={() => setHoldingCoin(coin.id)}>
                      Set Holding
                    </button>
                    <button type="button" className="ghost" onClick={() => setAlertCoin(coin.id)}>
                      Set Alert
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );

  const DashboardPage = () => (
    <div className="page-stack">
      <header className="top-bar">
        <div className="top-bar-left">
          <p className="eyebrow">Crypto Tracker</p>
          <h1>Market Overview</h1>
          <p className="hero-copy">Fast market pulse, portfolio tracking, alerts, and watchlists in one clean crypto dashboard.</p>
        </div>
        <div className="kpi-grid">
          <article><span>Coins Loaded</span><strong>{market.length}</strong></article>
          <article><span>Watchlist</span><strong>{watchlist.size}</strong></article>
          <article><span>Portfolio Value</span><strong>{formatMoney(portfolioSummary.totalValue)}</strong></article>
        </div>
      </header>

      <section className="dashboard-grid">
        <article className="panel panel-wide">
          <div className="panel-head">
            <h2>Market</h2>
            <div className="controls-row">
              <input value={query} onChange={(event) => setQuery(event.target.value)} className="text-input" placeholder="Search coin by name or symbol" />
              <label className="switch-row">
                <input type="checkbox" checked={onlyWatchlist} onChange={(event) => setOnlyWatchlist(event.target.checked)} />
                Watchlist only
              </label>
              <select value={sortField} onChange={(event) => setSortField(event.target.value as SortField)}>
                <option value="marketCapRank">Sort by Rank</option>
                <option value="currentPrice">Sort by Price</option>
                <option value="marketCap">Sort by Market Cap</option>
                <option value="priceChangePercentage24h">Sort by 24h Change</option>
              </select>
              <select value={sortDirection} onChange={(event) => setSortDirection(event.target.value as SortDirection)}>
                <option value="asc">Lowest to Highest</option>
                <option value="desc">Highest to Lowest</option>
              </select>
            </div>
          </div>

          {loading ? <p className="muted">Loading market data...</p> : null}
          {error ? <p className="error-text">{error}</p> : null}

          <MarketTable rows={pagedCoins} />

          <div className="market-pagination" aria-label="Market pagination">
            <p className="muted pagination-summary">
              Showing {pageStart}-{pageEnd} of {sortedCoins.length} coins
            </p>
            <div className="pagination-controls">
              <button type="button" className="ghost" disabled={marketPage <= 1} onClick={() => setMarketPage((current) => Math.max(1, current - 1))}>
                Previous
              </button>
              <span className="page-indicator">Page {marketPage} / {totalMarketPages}</span>
              <button type="button" className="ghost" disabled={marketPage >= totalMarketPages} onClick={() => setMarketPage((current) => Math.min(totalMarketPages, current + 1))}>
                Next
              </button>
            </div>
          </div>
        </article>

        <article className="panel">
          <div className="panel-head">
            <h2>{selectedCoin ? selectedCoin.name : "Coin Detail"}</h2>
            <div className="chart-tabs">
              <button type="button" className={chartDays === 1 ? "active" : ""} onClick={() => setChartDays(1)}>24h</button>
              <button type="button" className={chartDays === 7 ? "active" : ""} onClick={() => setChartDays(7)}>7d</button>
            </div>
          </div>

          {selectedCoin ? (
            <div className="coin-metrics">
              <span>Price: {formatMoney(selectedCoin.currentPrice)}</span>
              <span className={selectedCoin.priceChangePercentage24h >= 0 ? "up" : "down"}>24h: {formatPercent(selectedCoin.priceChangePercentage24h)}</span>
              <span>Volume: {compactFormatter.format(selectedCoin.totalVolume)}</span>
            </div>
          ) : null}

          {chartLoading ? <p className="muted">Loading chart...</p> : <LineChart points={chartPoints} />}

          <div className="insight-grid">
            <article className="mini-card">
              <span>Top Gainer</span>
              <strong>{topMovers[0]?.name ?? "-"}</strong>
              <p className="up">{formatPercent(topMovers[0]?.priceChangePercentage24h)}</p>
            </article>
            <article className="mini-card">
              <span>Top Loser</span>
              <strong>{topLosers[0]?.name ?? "-"}</strong>
              <p className="down">{formatPercent(topLosers[0]?.priceChangePercentage24h)}</p>
            </article>
          </div>
        </article>

        <article className="panel">
          <div className="panel-head">
            <h2>Portfolio</h2>
            <span className={portfolioSummary.totalPnl >= 0 ? "up" : "down"}>P/L: {formatMoney(portfolioSummary.totalPnl)}</span>
          </div>

          <form className="form-grid" onSubmit={addHolding}>
            <select value={holdingCoin} onChange={(event) => setHoldingCoin(event.target.value)}>
              {market.map((coin) => <option key={coin.id} value={coin.id}>{coin.name}</option>)}
            </select>
            <input className="text-input" value={holdingAmount} onChange={(event) => setHoldingAmount(event.target.value)} placeholder="Amount" />
            <input className="text-input" value={holdingAvgBuy} onChange={(event) => setHoldingAvgBuy(event.target.value)} placeholder="Avg buy price (optional)" />
            <button className="solid" type="submit">Save Holding</button>
          </form>

          <ul className="item-list">
            {portfolioSummary.rows.map((row) => (
              <li key={row.coinId}>
                <div>
                  <strong>{market.find((coin) => coin.id === row.coinId)?.name ?? row.coinId}</strong>
                  <p>{amountFormatter.format(row.amount)} units • Value {formatMoney(row.currentValue)}</p>
                </div>
                <div className="row-actions">
                  <span className={row.pnl >= 0 ? "up" : "down"}>{formatMoney(row.pnl)}</span>
                  <button type="button" className="ghost" onClick={() => setPortfolio((current) => removeHolding(current, row.coinId))}>
                    Remove
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </article>

        <article className="panel">
          <div className="panel-head">
            <h2>Alerts</h2>
            <button type="button" className="ghost" onClick={() => void requestNotifications()}>
              {notificationEnabled ? "Notifications On" : "Enable Notifications"}
            </button>
          </div>

          <form className="form-grid" onSubmit={addAlert}>
            <select value={alertCoin} onChange={(event) => setAlertCoin(event.target.value)}>
              {market.map((coin) => <option key={coin.id} value={coin.id}>{coin.name}</option>)}
            </select>
            <select value={alertDirection} onChange={(event) => setAlertDirection(event.target.value as AlertDirection)}>
              <option value="above">Above</option>
              <option value="below">Below</option>
            </select>
            <input className="text-input" value={alertTarget} onChange={(event) => setAlertTarget(event.target.value)} placeholder="Target price" />
            <button className="solid" type="submit">Add Alert</button>
          </form>

          <ul className="item-list">
            {alerts.map((alert) => {
              const coin = market.find((item) => item.id === alert.coinId);
              return (
                <li key={alert.id}>
                  <div>
                    <strong>{coin?.name ?? alert.coinId}</strong>
                    <p>{alert.direction === "above" ? "Above" : "Below"} {formatMoney(alert.targetPrice)}</p>
                  </div>
                  <div className="row-actions">
                    <span className={alert.enabled ? "up" : "muted"}>{alert.enabled ? "Active" : "Triggered"}</span>
                    <button type="button" className="ghost" onClick={() => setAlerts((current) => removeAlert(current, alert.id))}>
                      Delete
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>

          <h3>Recent Triggered Alerts</h3>
          <ul className="item-list">
            {triggeredAlerts.map((hit) => {
              const coin = market.find((item) => item.id === hit.coinId);
              return (
                <li key={`${hit.alertId}-${hit.triggeredAt}`}>
                  <div>
                    <strong>{coin?.name ?? hit.coinId}</strong>
                    <p>{hit.direction === "above" ? "Above" : "Below"} {formatMoney(hit.targetPrice)} at {formatMoney(hit.currentPrice)}</p>
                  </div>
                  <span className="muted">{new Date(hit.triggeredAt).toLocaleTimeString()}</span>
                </li>
              );
            })}
          </ul>
        </article>
      </section>
    </div>
  );

  const PortfolioPage = () => (
    <section className="page-stack">
      <div className="page-header">
        <h1>Portfolio</h1>
        <p>Track holdings, value, and performance.</p>
      </div>
      <article className="panel">
        <div className="panel-head">
          <h2>Holdings</h2>
          <span className={portfolioSummary.totalPnl >= 0 ? "up" : "down"}>P/L: {formatMoney(portfolioSummary.totalPnl)}</span>
        </div>
        <form className="form-grid" onSubmit={addHolding}>
          <select value={holdingCoin} onChange={(event) => setHoldingCoin(event.target.value)}>
            {market.map((coin) => <option key={coin.id} value={coin.id}>{coin.name}</option>)}
          </select>
          <input className="text-input" value={holdingAmount} onChange={(event) => setHoldingAmount(event.target.value)} placeholder="Amount" />
          <input className="text-input" value={holdingAvgBuy} onChange={(event) => setHoldingAvgBuy(event.target.value)} placeholder="Avg buy price (optional)" />
          <button className="solid" type="submit">Save Holding</button>
        </form>
        <ul className="item-list">
          {portfolioSummary.rows.map((row) => (
            <li key={row.coinId}>
              <div>
                <strong>{market.find((coin) => coin.id === row.coinId)?.name ?? row.coinId}</strong>
                <p>{amountFormatter.format(row.amount)} units • Value {formatMoney(row.currentValue)}</p>
              </div>
              <div className="row-actions">
                <span className={row.pnl >= 0 ? "up" : "down"}>{formatMoney(row.pnl)}</span>
                <button type="button" className="ghost" onClick={() => setPortfolio((current) => removeHolding(current, row.coinId))}>
                  Remove
                </button>
              </div>
            </li>
          ))}
        </ul>
      </article>
    </section>
  );

  const WatchlistPage = () => (
    <section className="page-stack">
      <div className="page-header">
        <h1>Watchlist</h1>
        <p>Focused on the coins you are tracking.</p>
      </div>
      <article className="panel panel-wide">
        <MarketTable rows={watchlistCoins.length > 0 ? watchlistCoins : sortedCoins.slice(0, 12)} />
      </article>
    </section>
  );

  const AlertsPage = () => (
    <section className="page-stack">
      <div className="page-header">
        <h1>Alerts</h1>
        <p>Set price triggers and monitor recent hits.</p>
      </div>
      <article className="panel">
        <div className="panel-head">
          <h2>Price Alerts</h2>
          <button type="button" className="ghost" onClick={() => void requestNotifications()}>
            {notificationEnabled ? "Notifications On" : "Enable Notifications"}
          </button>
        </div>
        <form className="form-grid" onSubmit={addAlert}>
          <select value={alertCoin} onChange={(event) => setAlertCoin(event.target.value)}>
            {market.map((coin) => <option key={coin.id} value={coin.id}>{coin.name}</option>)}
          </select>
          <select value={alertDirection} onChange={(event) => setAlertDirection(event.target.value as AlertDirection)}>
            <option value="above">Above</option>
            <option value="below">Below</option>
          </select>
          <input className="text-input" value={alertTarget} onChange={(event) => setAlertTarget(event.target.value)} placeholder="Target price" />
          <button className="solid" type="submit">Add Alert</button>
        </form>
        <ul className="item-list">
          {alerts.map((alert) => {
            const coin = market.find((item) => item.id === alert.coinId);
            return (
              <li key={alert.id}>
                <div>
                  <strong>{coin?.name ?? alert.coinId}</strong>
                  <p>{alert.direction === "above" ? "Above" : "Below"} {formatMoney(alert.targetPrice)}</p>
                </div>
                <div className="row-actions">
                  <span className={alert.enabled ? "up" : "muted"}>{alert.enabled ? "Active" : "Triggered"}</span>
                  <button type="button" className="ghost" onClick={() => setAlerts((current) => removeAlert(current, alert.id))}>
                    Delete
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      </article>
      <article className="panel">
        <h2>Triggered</h2>
        <ul className="item-list">
          {triggeredAlerts.map((hit) => {
            const coin = market.find((item) => item.id === hit.coinId);
            return (
              <li key={`${hit.alertId}-${hit.triggeredAt}`}>
                <div>
                  <strong>{coin?.name ?? hit.coinId}</strong>
                  <p>{hit.direction === "above" ? "Above" : "Below"} {formatMoney(hit.targetPrice)} at {formatMoney(hit.currentPrice)}</p>
                </div>
                <span className="muted">{new Date(hit.triggeredAt).toLocaleTimeString()}</span>
              </li>
            );
          })}
        </ul>
      </article>
    </section>
  );

  const OverviewPage = () => (
    <section className="page-stack">
      <div className="page-header">
        <h1>Overview</h1>
        <p>Quick snapshot of the selected market asset.</p>
      </div>
      <article className="panel">
        <div className="panel-head">
          <h2>{selectedCoin ? selectedCoin.name : "Selected Coin"}</h2>
          <div className="chart-tabs">
            <button type="button" className={chartDays === 1 ? "active" : ""} onClick={() => setChartDays(1)}>24h</button>
            <button type="button" className={chartDays === 7 ? "active" : ""} onClick={() => setChartDays(7)}>7d</button>
          </div>
        </div>
        {selectedCoin ? (
          <div className="coin-metrics">
            <span>Price: {formatMoney(selectedCoin.currentPrice)}</span>
            <span className={selectedCoin.priceChangePercentage24h >= 0 ? "up" : "down"}>24h: {formatPercent(selectedCoin.priceChangePercentage24h)}</span>
            <span>Volume: {compactFormatter.format(selectedCoin.totalVolume)}</span>
          </div>
        ) : null}
        {chartLoading ? <p className="muted">Loading chart...</p> : <LineChart points={chartPoints} />}
      </article>
    </section>
  );

  const TrendingPage = () => (
    <section className="page-stack">
      <div className="page-header">
        <h1>Trending</h1>
        <p>Top movers across the current market snapshot.</p>
      </div>
      <article className="panel panel-wide">
        <MarketTable rows={topMovers.length > 0 ? topMovers : sortedCoins.slice(0, 12)} />
      </article>
      <article className="panel panel-wide">
        <h2>Weakest Movers</h2>
        <MarketTable rows={topLosers.length > 0 ? topLosers : sortedCoins.slice(0, 12)} />
      </article>
    </section>
  );

  const NewsPage = () => (
    <section className="page-stack">
      <div className="page-header">
        <h1>News</h1>
        <p>Market headlines and quick context for the crypto session.</p>
      </div>
      <section className="news-grid">
        {[
          {
            title: "Bitcoin remains the benchmark",
            body: `${selectedCoin?.name ?? "Bitcoin"} is currently trading around ${formatMoney(selectedCoin?.currentPrice)} with a ${formatPercent(selectedCoin?.priceChangePercentage24h)} move over the last 24 hours.`,
          },
          {
            title: "Watchlist momentum",
            body: `${watchlist.size} assets are on your watchlist right now. Use alerts to catch breakouts without staring at the screen.`,
          },
          {
            title: "Portfolio snapshot",
            body: `Your tracked portfolio is worth ${formatMoney(portfolioSummary.totalValue)} with a combined P/L of ${formatMoney(portfolioSummary.totalPnl)}.`,
          },
        ].map((item) => (
          <article className="panel news-card" key={item.title}>
            <span className="news-chip">Update</span>
            <h2>{item.title}</h2>
            <p className="muted">{item.body}</p>
          </article>
        ))}
      </section>
    </section>
  );

  return (
    <BrowserRouter>
      <div className={`app-layout ${sidebarOpen ? "sidebar-open" : "sidebar-collapsed"}`}>
        <Sidebar
          collapsed={!sidebarOpen}
          onToggle={() => setSidebarOpen((current) => !current)}
          themeMode={themeMode}
          onThemeToggle={() => setThemeMode((current) => (current === "dark" ? "light" : "dark"))}
        />

        <main className="app-main">
          <Routes>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/portfolio" element={<PortfolioPage />} />
            <Route path="/watchlist" element={<WatchlistPage />} />
            <Route path="/alerts" element={<AlertsPage />} />
            <Route path="/overview" element={<OverviewPage />} />
            <Route path="/trending" element={<TrendingPage />} />
            <Route path="/news" element={<NewsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}

export default App;