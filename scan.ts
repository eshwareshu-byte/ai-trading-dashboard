import type { NextApiRequest, NextApiResponse } from "next";
import yahooFinance from "yahoo-finance2";
import dayjs from "dayjs";
import { indicators, fvgFlags, liquiditySweep, choch, breakout, score, summarizeLatest, Bar } from "../../lib/signals";
import { INDEX_TICKERS, FNO_TICKERS, CRYPTO_TICKERS, COMMO_TICKERS } from "../../data/universe";
type Data = { rows: any[], error?: string };
function mapTimeframe(tf:string){
  if (tf==="1m") return { interval:"1m", range:"5d" };
  if (tf==="5m") return { interval:"5m", range:"30d" };
  return { interval:"15m", range:"60d" };
}
const MARKET_MAP: Record<string, string[]> = {
  "indices": Object.values(INDEX_TICKERS),
  "fno": FNO_TICKERS,
  "crypto": CRYPTO_TICKERS,
  "commodities": Object.values(COMMO_TICKERS),
};
export default async function handler(req: NextApiRequest, res: NextApiResponse<Data>) {
  try {
    const market = String(req.query.market || "indices").toLowerCase();
    const tf = String(req.query.tf || "5m").toLowerCase();
    const tickers = MARKET_MAP[market] || MARKET_MAP["indices"];
    const { interval, range } = mapTimeframe(tf);
    const rows: any[] = [];
    for (const ticker of tickers){
      try {
        const ch:any = await yahooFinance.chart(ticker, { interval, range });
        const bars: Bar[] = (ch?.quotes||[]).map((q:any)=> ({
          time: (q.date ? new Date(q.date).getTime() : Date.now()),
          open: Number(q.open||0), high:Number(q.high||0), low:Number(q.low||0), close:Number(q.close||0),
          volume: Number(q.volume||0)
        })).filter(b=>b.high>0 && b.low>0 && b.close>0);
        if (bars.length < 50) continue;
        const ind = indicators(bars);
        const fvg = fvgFlags(bars);
        const liq = liquiditySweep(bars);
        const cho = choch(bars);
        const brk = breakout(bars);
        const sc = score(bars, { rsi: ind.rsi, fvg, liq, chochTag: cho, brk });
        const sum = summarizeLatest(bars, { fvg, liq, chochTag: cho, brk });
        rows.push({
          ticker,
          signals: sum.signals,
          rsi: Math.round((ind.rsi.at(-1) ?? 0)*10)/10,
          score: Math.round((sc.at(-1) ?? 0)*100)/100,
          updated: dayjs(bars.at(-1)?.time).format("YYYY-MM-DD HH:mm")
        });
      } catch (e:any){
        // skip
      }
    }
    rows.sort((a,b)=> b.score - a.score);
    res.status(200).json({ rows });
  } catch (err:any){
    res.status(200).json({ rows: [], error: err?.message || "unknown error" });
  }
}