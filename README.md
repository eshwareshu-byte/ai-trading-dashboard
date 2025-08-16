# AI Trading Scanner — Next.js (Vercel-ready)
Lightweight, public dashboard that scans Nifty, Sensex, F&O (top 50), Crypto and Commodities with SMC signals + RSI.
## Deploy on Vercel
1) Create a new **public** repo on GitHub and upload these files.
2) On **vercel.com** → New Project → Import the repo → Deploy.
3) Open the app → choose Market and Timeframe.
## Local Dev
npm i
npm run dev
## Notes
- API `/api/scan` uses `yahoo-finance2` (server-side) to fetch intraday data.
- 1m≈5d, 5m≈30d, 15m≈60d range. Some tickers may rate-limit; click Refresh.
