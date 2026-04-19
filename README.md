# Crypto Tracker

Crypto Tracker is a React + TypeScript web app that shows live market prices and includes personal tracking tools.

## Implemented In This Pass

- Live market list from CoinGecko (top 60 by market cap)
- Search by coin name or symbol
- Watchlist with backend sync and local fallback
- Coin detail chart (24h and 7d)
- Portfolio holdings with value and P/L summary
- Price alerts (above or below target) with trigger history and backend sync
- Browser notifications support for triggered alerts

## Tech Stack

- React 19
- TypeScript
- Vite
- CoinGecko public API
- Express backend API (file-based persistence)

## Run Locally

1. Install dependencies:

   npm install

2. Start backend API in terminal 1:

   npm run server

3. Start frontend in terminal 2:

   npm run dev

4. Create production build:

   npm run build

## Notes

- Backend API runs at http://localhost:4000 by default.
- Frontend API base URL uses VITE_API_BASE_URL (default http://localhost:4000).
- App persists watchlist, portfolio, and alerts to backend, and falls back to local storage when backend is unavailable.
- Price data refreshes every 60 seconds.
- Triggered alerts are auto-disabled to avoid repeated firing spam.
