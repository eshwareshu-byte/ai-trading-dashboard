import { useEffect, useState } from "react";
import Head from "next/head";
type Row = { ticker:string; signals:string; rsi:number; score:number; updated:string };
export default function Home(){
  const [market, setMarket] = useState("indices");
  const [tf, setTf] = useState("5m");
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(false);
  const [theme, setTheme] = useState<"dark"|"light">("dark");
  const [error, setError] = useState<string|undefined>();
  useEffect(()=> { document.documentElement.classList.toggle("light", theme==="light"); }, [theme]);
  async function load(){
    setLoading(true); setError(undefined);
    try { const r = await fetch(`/api/scan?market=${market}&tf=${tf}`);
      const j = await r.json(); setRows(j.rows||[]); if (j.error) setError(j.error);
    } catch(e:any){ setError(e?.message||"failed"); } finally { setLoading(false); } }
  useEffect(()=>{ load(); }, [market, tf]);
  return (<>
    <Head><title>AI Trading Scanner — Nifty/Sensex/F&O + Crypto/Commodities</title></Head>
    <header className="header">
      <b>🧠 AI Trading Scanner</b><span className="badge">Lightweight</span>
      <div style={{marginLeft:"auto", display:"flex", gap:8}}>
        <button onClick={()=>setTheme(theme==="dark"?"light":"dark")}>{theme==="dark"?"🌙 Dark":"☀️ Light"}</button>
        <button onClick={load}>↻ Refresh</button>
      </div>
    </header>
    <main className="container">
      <div className="card">
        <div className="controls">
          <label>Market&nbsp;
            <select value={market} onChange={e=>setMarket(e.target.value)}>
              <option value="indices">Indices (Nifty/Sensex)</option>
              <option value="fno">F&O (Top 50)</option>
              <option value="crypto">Crypto</option>
              <option value="commodities">Commodities</option>
            </select>
          </label>
          <label>Timeframe&nbsp;
            <select value={tf} onChange={e=>setTf(e.target.value)}>
              <option value="1m">1 min</option>
              <option value="5m">5 min</option>
              <option value="15m">15 min</option>
            </select>
          </label>
          <span className="badge">{rows.length} results</span>
        </div>
        {loading ? <p>Loading…</p> : (
          <div style={{overflowX:"auto"}}>
            <table className="table">
              <thead><tr><th>Ticker</th><th>Signals</th><th>RSI</th><th>AI Score</th><th>Updated</th></tr></thead>
              <tbody>
                {rows.map((r,i)=> (
                  <tr key={r.ticker+i}>
                    <td><b>{r.ticker}</b></td>
                    <td>{r.signals}</td>
                    <td>{Number.isFinite(r.rsi)? r.rsi.toFixed(1): "—"}</td>
                    <td><b className={r.score>=0? "signal-up":"signal-dn"}>{r.score.toFixed(2)}</b></td>
                    <td>{r.updated}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {error && <p style={{color:"#f87171"}}>Error: {error}</p>}
      </div>
      <p className="footer">Educational purposes only. Not investment advice.</p>
    </main>
  </>); }