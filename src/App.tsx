import { useEffect, useMemo, useState } from "react";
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
import {
  loadWatchlist,
  saveWatchlist,
  toggleWatchlistCoin,
} from "./features/watchlist/watchlistStore";
import {
  fetchCoinChart,
  fetchMarkets,
  type ChartPoint,
  type MarketCoin,
} from "./lib/api/coingeckoClient";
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
type SortField =
  | "marketCapRank"
  | "currentPrice"
  | "marketCap"
  | "priceChangePercentage24h";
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

function formatPercent(value: number | null | undefined): string {
  const safeValue =
    typeof value === "number" && Number.isFinite(value) ? value : 0;
  const sign = safeValue > 0 ? "+" : "";
  return `${sign}${safeValue.toFixed(2)}%`;
}

function formatMoney(value: number | null | undefined): string {
  const safeValue =
    typeof value === "number" && Number.isFinite(value) ? value : 0;
  if (Math.abs(safeValue) >= 1_000_000) {
    return `${safeValue < 0 ? "-" : ""}${currencyFormatter.format(Math.abs(safeValue))}`;
  }
  return currencyFormatter.format(safeValue);
}

function LineChart({ points }: { points: ChartPoint[] }) {
  if (points.length === 0) {
    return <p className="muted">No chart data yet.</p>;
  }

  const width = 560;
  const height = 220;
  const padding = 20;
  const prices = points.map((point) => point.price);
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  const range = max - min || 1;

  const polyline = points
    .map((point, index) => {
      const x =
        padding +
        (index / Math.max(points.length - 1, 1)) * (width - padding * 2);
      const y =
        height -
        padding -
        ((point.price - min) / range) * (height - padding * 2);
      return `${x},${y}`;
    })
    .join(" ");

  const strokeClass =
    points[points.length - 1].price >= points[0].price
      ? "line-up"
      : "line-down";

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="price-chart"
      role="img"
      aria-label="Price chart"
    >
      <polyline points={polyline} className={`price-line ${strokeClass}`} />
    </svg>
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

  const [watchlist, setWatchlist] = useState<Set<string>>(() =>
    loadWatchlist(),
  );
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
    typeof Notification !== "undefined" &&
      Notification.permission === "granted",
  );

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeMenu, setActiveMenu] = useState("dashboard");
  const [marketPage, setMarketPage] = useState(1);

  useEffect(() => {
    let mounted = true;

    const syncFromBackend = async () => {
      try {
        const [remoteWatchlist, remotePortfolio, remoteAlerts] =
          await Promise.all([
            fetchBackendWatchlist(),
            fetchBackendPortfolio(),
            fetchBackendAlerts(),
          ]);

        if (!mounted) {
          return;
        }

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
        if (!mounted) {
          return;
        }

        setMarket(coins);
        setSelectedCoinId((current) =>
          coins.some((coin) => coin.id === current)
            ? current
            : (coins[0]?.id ?? "bitcoin"),
        );
        setHoldingCoin((current) =>
          coins.some((coin) => coin.id === current)
            ? current
            : (coins[0]?.id ?? "bitcoin"),
        );
        setAlertCoin((current) =>
          coins.some((coin) => coin.id === current)
            ? current
            : (coins[0]?.id ?? "bitcoin"),
        );
      } catch (marketError) {
        if (!mounted) {
          return;
        }

        setError(
          marketError instanceof Error
            ? marketError.message
            : "Failed to load market data.",
        );
      } finally {
        if (mounted) {
          setLoading(false);
        }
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
    if (!selectedCoinId) {
      return;
    }

    let mounted = true;
    const loadChart = async () => {
      try {
        setChartLoading(true);
        const points = await fetchCoinChart(selectedCoinId, chartDays);
        if (mounted) {
          setChartPoints(points);
        }
      } catch {
        if (mounted) {
          setChartPoints([]);
        }
      } finally {
        if (mounted) {
          setChartLoading(false);
        }
      }
    };

    void loadChart();
    return () => {
      mounted = false;
    };
  }, [selectedCoinId, chartDays]);

  useEffect(() => {
    if (market.length === 0 || alerts.length === 0) {
      return;
    }

    const hits = evaluateAlerts(alerts, market);
    if (hits.length === 0) {
      return;
    }

    const hitIds = new Set(hits.map((hit) => hit.alertId));
    setAlerts((current) =>
      current.map((alert) =>
        hitIds.has(alert.id) ? { ...alert, enabled: false } : alert,
      ),
    );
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

  const selectedCoin = useMemo(
    () => market.find((coin) => coin.id === selectedCoinId) ?? null,
    [market, selectedCoinId],
  );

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

  const totalMarketPages = Math.max(
    1,
    Math.ceil(sortedCoins.length / MARKET_PAGE_SIZE),
  );

  useEffect(() => {
    setMarketPage(1);
  }, [query, onlyWatchlist, sortField, sortDirection]);

  useEffect(() => {
    if (marketPage > totalMarketPages) {
      setMarketPage(totalMarketPages);
    }
  }, [marketPage, totalMarketPages]);

  const pagedCoins = useMemo(() => {
    const start = (marketPage - 1) * MARKET_PAGE_SIZE;
    return sortedCoins.slice(start, start + MARKET_PAGE_SIZE);
  }, [marketPage, sortedCoins]);

  const pageStart =
    sortedCoins.length === 0 ? 0 : (marketPage - 1) * MARKET_PAGE_SIZE + 1;
  const pageEnd = Math.min(marketPage * MARKET_PAGE_SIZE, sortedCoins.length);

  const portfolioSummary = useMemo(
    () => summarizePortfolio(portfolio, market),
    [portfolio, market],
  );

  const requestNotifications = async () => {
    if (typeof Notification === "undefined") {
      return;
    }
    const permission = await Notification.requestPermission();
    setNotificationEnabled(permission === "granted");
  };

  const addHolding = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const amount = Number(holdingAmount);
    const avgBuyValue = holdingAvgBuy.trim().length
      ? Number(holdingAvgBuy)
      : undefined;
    if (!Number.isFinite(amount) || amount <= 0) {
      return;
    }

    const next = upsertHolding(portfolio, {
      coinId: holdingCoin,
      amount,
      avgBuyPrice:
        avgBuyValue && Number.isFinite(avgBuyValue) ? avgBuyValue : undefined,
    });
    setPortfolio(next);
    setHoldingAmount("");
    setHoldingAvgBuy("");
  };

  const addAlert = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const target = Number(alertTarget);
    if (!Number.isFinite(target) || target <= 0) {
      return;
    }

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

  return (
    <div
      className={`app-layout ${sidebarOpen ? "sidebar-open" : "sidebar-closed"}`}
    >
      {!sidebarOpen ? (
        <button
          type="button"
          className="sidebar-launcher"
          onClick={() => setSidebarOpen(true)}
          title="Open sidebar"
          aria-label="Open sidebar"
        >
          ☰
        </button>
      ) : null}

      <aside className={`sidebar ${sidebarOpen ? "open" : "closed"}`}>
        <div className="sidebar-toggle">
          <button
            type="button"
            className="toggle-btn"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            title={sidebarOpen ? "Close sidebar" : "Open sidebar"}
          >
            ←
          </button>
        </div>
        <div className="sidebar-top">
          <button
            type="button"
            className="sidebar-logo"
            title="Crypto Tracker"
            aria-label="Home"
          >
            🪙
          </button>
        </div>

        <nav className="sidebar-nav-main" aria-label="Main navigation">
          <button
            type="button"
            className={`sidebar-nav-item ${activeMenu === "dashboard" ? "active" : ""}`}
            onClick={() => setActiveMenu("dashboard")}
            title="Dashboard"
            aria-label="Dashboard"
          >
            <span className="nav-icon">📊</span>
            <span className="nav-label">Dashboard</span>
          </button>
          <button
            type="button"
            className={`sidebar-nav-item ${activeMenu === "portfolio" ? "active" : ""}`}
            onClick={() => setActiveMenu("portfolio")}
            title="Portfolio"
            aria-label="Portfolio"
          >
            <span className="nav-icon">💼</span>
            <span className="nav-label">Portfolio</span>
          </button>
          <button
            type="button"
            className={`sidebar-nav-item ${activeMenu === "watchlist" ? "active" : ""}`}
            onClick={() => setActiveMenu("watchlist")}
            title="Watchlist"
            aria-label="Watchlist"
          >
            <span className="nav-icon">⭐</span>
            <span className="nav-label">Watchlist</span>
          </button>
          <button
            type="button"
            className={`sidebar-nav-item ${activeMenu === "alerts" ? "active" : ""}`}
            onClick={() => setActiveMenu("alerts")}
            title="Alerts"
            aria-label="Alerts"
          >
            <span className="nav-icon">🔔</span>
            <span className="nav-label">Alerts</span>
          </button>
        </nav>

        <nav className="sidebar-nav-market" aria-label="Market navigation">
          <p className="sidebar-section-title">Market</p>
          <button
            type="button"
            className={`sidebar-nav-item ${activeMenu === "market" ? "active" : ""}`}
            onClick={() => setActiveMenu("market")}
            title="Market Overview"
            aria-label="Market Overview"
          >
            <span className="nav-icon">📈</span>
            <span className="nav-label">Overview</span>
          </button>
          <button
            type="button"
            className={`sidebar-nav-item ${activeMenu === "trending" ? "active" : ""}`}
            onClick={() => setActiveMenu("trending")}
            title="Trending Coins"
            aria-label="Trending Coins"
          >
            <span className="nav-icon">🔥</span>
            <span className="nav-label">Trending</span>
          </button>
          <button
            type="button"
            className={`sidebar-nav-item ${activeMenu === "news" ? "active" : ""}`}
            onClick={() => setActiveMenu("news")}
            title="News"
            aria-label="News"
          >
            <span className="nav-icon">📰</span>
            <span className="nav-label">News</span>
          </button>
        </nav>

        <div className="sidebar-spacer"></div>

        <section className="sidebar-bottom">
          <button
            type="button"
            className={`sidebar-nav-item ${activeMenu === "settings" ? "active" : ""}`}
            onClick={() => setActiveMenu("settings")}
            title="Settings"
            aria-label="Settings"
          >
            <span className="nav-icon">⚙️</span>
            <span className="nav-label">Settings</span>
          </button>
          
          <div className="sidebar-profile">
            <div className="profile-avatar-small">S</div>
            <div className="profile-info">
              <p className="profile-name">Suraj</p>
              <p className="profile-role">Builder</p>
            </div>
          </div>

          <label className="sidebar-theme-toggle" title="Toggle dark mode">
            <input
              type="checkbox"
              checked={themeMode === "dark"}
              onChange={(event) =>
                setThemeMode(event.target.checked ? "dark" : "light")
              }
            />
            <span className="toggle-label">{themeMode === "dark" ? "🌙" : "☀️"}</span>
          </label>
        </section>
      </aside>

      <main className="app-shell">
        <header className="top-bar">
          <div className="top-bar-left">
            <p className="eyebrow">📊 Crypto Tracker</p>
            <h1>Market Overview</h1>
          </div>
          <div className="kpi-grid">
            <article>
              <span>Coins Loaded</span>
              <strong>{market.length}</strong>
            </article>
            <article>
              <span>Watchlist</span>
              <strong>{watchlist.size}</strong>
            </article>
            <article>
              <span>Portfolio Value</span>
              <strong>{formatMoney(portfolioSummary.totalValue)}</strong>
            </article>
          </div>
        </header>
        <section className="panel market-panel">
          <div className="panel-head">
            <h2>Market</h2>
            <div className="controls-row">
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                className="text-input"
                placeholder="Search coin by name or symbol"
              />
              <label className="switch-row">
                <input
                  type="checkbox"
                  checked={onlyWatchlist}
                  onChange={(event) => setOnlyWatchlist(event.target.checked)}
                />
                Watchlist only
              </label>
              <select
                value={sortField}
                onChange={(event) =>
                  setSortField(event.target.value as SortField)
                }
              >
                <option value="marketCapRank">Sort by Rank</option>
                <option value="currentPrice">Sort by Price</option>
                <option value="marketCap">Sort by Market Cap</option>
                <option value="priceChangePercentage24h">
                  Sort by 24h Change
                </option>
              </select>
              <select
                value={sortDirection}
                onChange={(event) =>
                  setSortDirection(event.target.value as SortDirection)
                }
              >
                <option value="asc">Lowest to Highest</option>
                <option value="desc">Highest to Lowest</option>
              </select>
            </div>
          </div>

          {loading ? <p className="muted">Loading market data...</p> : null}
          {error ? <p className="error-text">{error}</p> : null}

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
                {pagedCoins.map((coin) => {
                  const watching = watchlist.has(coin.id);

                  return (
                    <tr
                      key={coin.id}
                      className={selectedCoinId === coin.id ? "selected" : ""}
                      onClick={() => setSelectedCoinId(coin.id)}
                    >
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
                      <td
                        className={
                          coin.priceChangePercentage24h >= 0 ? "up" : "down"
                        }
                      >
                        {formatPercent(coin.priceChangePercentage24h)}
                      </td>
                      <td>{compactFormatter.format(coin.marketCap)}</td>
                      <td>
                        <div
                          className="action-buttons"
                          onClick={(event) => event.stopPropagation()}
                        >
                          <button
                            type="button"
                            className="ghost"
                            onClick={() =>
                              setWatchlist((current) =>
                                toggleWatchlistCoin(current, coin.id),
                              )
                            }
                          >
                            {watching ? "Unwatch" : "Watch"}
                          </button>
                          <button
                            type="button"
                            className="ghost"
                            onClick={() => setHoldingCoin(coin.id)}
                          >
                            Set Holding
                          </button>
                          <button
                            type="button"
                            className="ghost"
                            onClick={() => setAlertCoin(coin.id)}
                          >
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

          <div className="market-pagination" aria-label="Market pagination">
            <p className="muted pagination-summary">
              Showing {pageStart}-{pageEnd} of {sortedCoins.length} coins
            </p>
            <div className="pagination-controls">
              <button
                type="button"
                className="ghost"
                disabled={marketPage <= 1}
                onClick={() =>
                  setMarketPage((current) => Math.max(1, current - 1))
                }
              >
                Previous
              </button>
              <span className="page-indicator">
                Page {marketPage} / {totalMarketPages}
              </span>
              <button
                type="button"
                className="ghost"
                disabled={marketPage >= totalMarketPages}
                onClick={() =>
                  setMarketPage((current) =>
                    Math.min(totalMarketPages, current + 1),
                  )
                }
              >
                Next
              </button>
            </div>
          </div>
        </section>

        <section className="content-grid">
          <article className="panel detail-panel">
            <div className="panel-head">
              <h2>{selectedCoin ? selectedCoin.name : "Coin Detail"}</h2>
              <div className="chart-tabs">
                <button
                  type="button"
                  className={chartDays === 1 ? "active" : ""}
                  onClick={() => setChartDays(1)}
                >
                  24h
                </button>
                <button
                  type="button"
                  className={chartDays === 7 ? "active" : ""}
                  onClick={() => setChartDays(7)}
                >
                  7d
                </button>
              </div>
            </div>

            {selectedCoin ? (
              <div className="coin-metrics">
                <span>Price: {formatMoney(selectedCoin.currentPrice)}</span>
                <span
                  className={
                    selectedCoin.priceChangePercentage24h >= 0 ? "up" : "down"
                  }
                >
                  24h: {formatPercent(selectedCoin.priceChangePercentage24h)}
                </span>
                <span>
                  Volume: {compactFormatter.format(selectedCoin.totalVolume)}
                </span>
              </div>
            ) : null}

            {chartLoading ? (
              <p className="muted">Loading chart...</p>
            ) : (
              <LineChart points={chartPoints} />
            )}
          </article>

          <article className="panel portfolio-panel">
            <div className="panel-head">
              <h2>Portfolio</h2>
              <span className={portfolioSummary.totalPnl >= 0 ? "up" : "down"}>
                P/L: {formatMoney(portfolioSummary.totalPnl)}
              </span>
            </div>

            <form className="form-grid" onSubmit={addHolding}>
              <select
                value={holdingCoin}
                onChange={(event) => setHoldingCoin(event.target.value)}
              >
                {market.map((coin) => (
                  <option key={coin.id} value={coin.id}>
                    {coin.name}
                  </option>
                ))}
              </select>
              <input
                className="text-input"
                value={holdingAmount}
                onChange={(event) => setHoldingAmount(event.target.value)}
                placeholder="Amount"
              />
              <input
                className="text-input"
                value={holdingAvgBuy}
                onChange={(event) => setHoldingAvgBuy(event.target.value)}
                placeholder="Avg buy price (optional)"
              />
              <button className="solid" type="submit">
                Save Holding
              </button>
            </form>

            <ul className="item-list">
              {portfolioSummary.rows.map((row) => (
                <li key={row.coinId}>
                  <div>
                    <strong>
                      {market.find((coin) => coin.id === row.coinId)?.name ??
                        row.coinId}
                    </strong>
                    <p>
                      {amountFormatter.format(row.amount)} units • Value{" "}
                      {formatMoney(row.currentValue)}
                    </p>
                  </div>
                  <div className="row-actions">
                    <span className={row.pnl >= 0 ? "up" : "down"}>
                      {formatMoney(row.pnl)}
                    </span>
                    <button
                      type="button"
                      className="ghost"
                      onClick={() =>
                        setPortfolio((current) =>
                          removeHolding(current, row.coinId),
                        )
                      }
                    >
                      Remove
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </article>

          <article className="panel alerts-panel">
            <div className="panel-head">
              <h2>Alerts</h2>
              <button
                type="button"
                className="ghost"
                onClick={() => void requestNotifications()}
              >
                {notificationEnabled
                  ? "Notifications On"
                  : "Enable Notifications"}
              </button>
            </div>

            <form className="form-grid" onSubmit={addAlert}>
              <select
                value={alertCoin}
                onChange={(event) => setAlertCoin(event.target.value)}
              >
                {market.map((coin) => (
                  <option key={coin.id} value={coin.id}>
                    {coin.name}
                  </option>
                ))}
              </select>
              <select
                value={alertDirection}
                onChange={(event) =>
                  setAlertDirection(event.target.value as AlertDirection)
                }
              >
                <option value="above">Above</option>
                <option value="below">Below</option>
              </select>
              <input
                className="text-input"
                value={alertTarget}
                onChange={(event) => setAlertTarget(event.target.value)}
                placeholder="Target price"
              />
              <button className="solid" type="submit">
                Add Alert
              </button>
            </form>

            <ul className="item-list">
              {alerts.map((alert) => {
                const coin = market.find((item) => item.id === alert.coinId);
                return (
                  <li key={alert.id}>
                    <div>
                      <strong>{coin?.name ?? alert.coinId}</strong>
                      <p>
                        {alert.direction === "above" ? "Above" : "Below"}{" "}
                        {formatMoney(alert.targetPrice)}
                      </p>
                    </div>
                    <div className="row-actions">
                      <span className={alert.enabled ? "up" : "muted"}>
                        {alert.enabled ? "Active" : "Triggered"}
                      </span>
                      <button
                        type="button"
                        className="ghost"
                        onClick={() =>
                          setAlerts((current) => removeAlert(current, alert.id))
                        }
                      >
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
                      <p>
                        {hit.direction === "above" ? "Above" : "Below"}{" "}
                        {formatMoney(hit.targetPrice)} at{" "}
                        {formatMoney(hit.currentPrice)}
                      </p>
                    </div>
                    <span className="muted">
                      {new Date(hit.triggeredAt).toLocaleTimeString()}
                    </span>
                  </li>
                );
              })}
            </ul>
          </article>
        </section>

        <footer className="footer-muted">
          Auto-refresh every {REFRESH_MS / 1000} seconds. Data source:
          CoinGecko.
        </footer>
      </main>
    </div>
  );
}

export default App;
