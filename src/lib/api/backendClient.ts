import type { PriceAlert } from "../../features/alerts/alertsEngine";
import type { Holding } from "../../features/portfolio/portfolioStore";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ?? "http://localhost:4000";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...init,
  });

  if (!response.ok) {
    const message = await response.text();
    throw new Error(`Backend request failed (${response.status}): ${message}`);
  }

  return (await response.json()) as T;
}

export async function fetchBackendWatchlist(): Promise<string[]> {
  const data = await request<{ watchlist: string[] }>("/api/watchlist");
  return Array.isArray(data.watchlist) ? data.watchlist : [];
}

export async function saveBackendWatchlist(watchlist: string[]): Promise<void> {
  await request("/api/watchlist", {
    method: "PUT",
    body: JSON.stringify({ watchlist }),
  });
}

export async function fetchBackendPortfolio(): Promise<Holding[]> {
  const data = await request<{ portfolio: Holding[] }>("/api/portfolio");
  return Array.isArray(data.portfolio) ? data.portfolio : [];
}

export async function saveBackendPortfolio(
  portfolio: Holding[],
): Promise<void> {
  await request("/api/portfolio", {
    method: "PUT",
    body: JSON.stringify({ portfolio }),
  });
}

export async function fetchBackendAlerts(): Promise<PriceAlert[]> {
  const data = await request<{ alerts: PriceAlert[] }>("/api/alerts");
  return Array.isArray(data.alerts) ? data.alerts : [];
}

export async function saveBackendAlerts(alerts: PriceAlert[]): Promise<void> {
  await request("/api/alerts", {
    method: "PUT",
    body: JSON.stringify({ alerts }),
  });
}
