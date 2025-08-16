import { RSI } from "technicalindicators";
export type Bar = { time:number; open:number; high:number; low:number; close:number; volume:number };
export function indicators(bars: Bar[]) {
  const closes = bars.map(b=>b.close);
  const rsi = RSI.calculate({ values: closes, period: 14 });
  const rsiPadded = Array(bars.length - rsi.length).fill(null).concat(rsi);
  return { rsi: rsiPadded };
}
export function fvgFlags(bars: Bar[]) {
  const bull = bars.map((b,i)=> i>=2 ? (bars[i].low > bars[i-2].high) : false);
  const bear = bars.map((b,i)=> i>=2 ? (bars[i].high < bars[i-2].low) : false);
  return { bull, bear };
}
export function liquiditySweep(bars: Bar[], lookback=10) {
  const buy = Array(bars.length).fill(false);
  const sell = Array(bars.length).fill(false);
  for (let i=lookback;i<bars.length;i++){
    let prevHigh=-Infinity, prevLow=Infinity;
    for (let j=i-lookback;j<i;j++){ prevHigh=Math.max(prevHigh,bars[j].high); prevLow=Math.min(prevLow,bars[j].low); }
    if (bars[i].high>prevHigh && bars[i].close<prevHigh) buy[i]=true;
    if (bars[i].low<prevLow && bars[i].close>prevLow) sell[i]=true;
  }
  return { buy, sell };
}
export function choch(bars: Bar[]) {
  const tag = Array(bars.length).fill("");
  let lastHL:number|null=null, lastLH:number|null=null;
  for (let i=2;i<bars.length;i++){
    if (bars[i-1].high>bars[i-2].high && bars[i-1].low>bars[i-2].low) lastHL = bars[i-1].low;
    if (bars[i-1].high<bars[i-2].high && bars[i-1].low<bars[i-2].low) lastLH = bars[i-1].high;
    if (lastHL!==null && bars[i].low<lastHL){ tag[i]="Bearish CHoCH"; lastHL=null; }
    else if (lastLH!==null && bars[i].high>lastLH){ tag[i]="Bullish CHoCH"; lastLH=null; }
  }
  return tag;
}
export function breakout(bars: Bar[], window=20){
  const rng = bars.map(b=>b.high-b.low);
  const med = movingMedian(rng, window);
  const cons = rng.map((r,i)=> i<window? false : r < (med[i] ?? r));
  const consHigh = movingMax(bars.map(b=>b.high), window);
  const consLow  = movingMin(bars.map(b=>b.low),  window);
  const up = bars.map((b,i)=> i>0 ? (b.close > (consHigh[i-1]??Infinity) && (cons[i-1]||false)) : false);
  const dn = bars.map((b,i)=> i>0 ? (b.close < (consLow[i-1]??-Infinity) && (cons[i-1]||false)) : false);
  return { up, dn };
}
function movingMax(a:number[], w:number){ const out:Array<number|null>=[]; for(let i=0;i<a.length;i++){ if(i<w-1) out.push(null); else out.push(Math.max(...a.slice(i-w+1,i+1))); } return out; }
function movingMin(a:number[], w:number){ const out:Array<number|null>=[]; for(let i=0;i<a.length;i++){ if(i<w-1) out.push(null); else out.push(Math.min(...a.slice(i-w+1,i+1))); } return out; }
function movingMedian(a:number[], w:number){ const out:Array<number|null>=[]; for(let i=0;i<a.length;i++){ if(i<w-1) out.push(null); else { const s=[...a.slice(i-w+1,i+1)].sort((x,y)=>x-y); const mid=Math.floor(s.length/2); out.push(s.length%2? s[mid]: (s[mid-1]+s[mid])/2); } } return out; }
export function score(bars: Bar[], ctx:{rsi:(number|null)[], fvg:{bull:boolean[],bear:boolean[]}, liq:{buy:boolean[], sell:boolean[]}, chochTag:string[], brk:{up:boolean[], dn:boolean[]}}){
  const n=bars.length; const out = Array(n).fill(0);
  for (let i=0;i<n;i++){
    if (ctx.fvg.bull[i]) out[i]+=1;
    if (ctx.fvg.bear[i]) out[i]-=1;
    if (ctx.liq.buy[i]) out[i]+=2;
    if (ctx.liq.sell[i]) out[i]-=2;
    if (ctx.chochTag[i]==="Bullish CHoCH") out[i]+=2;
    if (ctx.chochTag[i]==="Bearish CHoCH") out[i]-=2;
    if (ctx.brk.up[i]) out[i]+=1;
    if (ctx.brk.dn[i]) out[i]-=1;
    const r = ctx.rsi[i];
    if (typeof r === "number"){
      if (r>45 && r<65) out[i]+=1;
      if (r>70 || r<30) out[i]-=1;
    }
  }
  return out;
}
export function summarizeLatest(bars: Bar[], ctx:any){
  const i = bars.length-1;
  const sigs:string[] = [];
  if (ctx.fvg.bull[i]) sigs.push("FVG Bullish");
  if (ctx.fvg.bear[i]) sigs.push("FVG Bearish");
  if (ctx.liq.buy[i]) sigs.push("Liquidity Sweep BUY");
  if (ctx.liq.sell[i]) sigs.push("Liquidity Sweep SELL");
  if (ctx.brk.up[i]) sigs.push("Breakout Up");
  if (ctx.brk.dn[i]) sigs.push("Breakdown Down");
  if (ctx.chochTag[i]) sigs.push(ctx.chochTag[i]);
  return { signals: sigs.join(", ") || "—" };
}