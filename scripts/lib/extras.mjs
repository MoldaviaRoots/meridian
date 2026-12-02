// Informații utile pe lângă știri: curs BNR, piețe, criptomonede, „Azi în istorie".
// Fiecare sursă e opțională: dacă una nu răspunde, restul merg mai departe.

const UA = 'Mozilla/5.0 (compatible; MeridianNews/1.0; +https://github.com)';
const get = (url, opts = {}) => fetch(url, { headers: { 'User-Agent': UA, ...opts.headers }, signal: AbortSignal.timeout(15000) });

// ── Cursul BNR (ultimele două ședințe, pentru variație) ─────────────────────
const BROWSER = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36' };
export async function bnr() {
  for (const url of ['https://www.bnr.ro/nbrfxrates10days.xml', 'https://www.bnr.ro/nbrfxrates.xml', 'https://bnr.ro/nbrfxrates.xml']) {
    try { const r = parseBnr(await (await get(url, { headers: BROWSER })).text()); if (r) return r; } catch {}
  }
  // rezervă: cursul de referință al Băncii Centrale Europene
  const j = await (await get('https://api.frankfurter.app/latest?from=EUR&to=RON,USD,GBP,CHF')).json();
  const ron = j.rates?.RON;
  if (!ron) throw new Error('fără curs valutar');
  return {
    source: 'BCE',
    date: j.date,
    rates: [['EUR', ron], ['USD', ron / j.rates.USD], ['GBP', ron / j.rates.GBP], ['CHF', ron / j.rates.CHF]]
      .filter(([, v]) => isFinite(v)).map(([code, v]) => ({ code, value: +v.toFixed(4), change: null })),
  };
}
function parseBnr(xml) {
  const cubes = [...xml.matchAll(/<Cube date="([\d-]+)">([\s\S]*?)<\/Cube>/g)]
    .map(m => ({ date: m[1], rates: Object.fromEntries([...m[2].matchAll(/<Rate currency="(\w+)"(?: multiplier="(\d+)")?>([\d.]+)<\/Rate>/g)]
      .map(r => [r[1], parseFloat(r[3]) / (r[2] ? parseInt(r[2]) : 1)])) }))
    .sort((a, b) => b.date.localeCompare(a.date));
  if (!cubes.length) return null;
  const [now, prev] = cubes;
  const pick = ['EUR', 'USD', 'GBP', 'CHF', 'MDL', 'XAU'];
  return {
    source: 'BNR',
    date: now.date,
    rates: pick.filter(c => now.rates[c]).map(c => ({
      code: c,
      value: now.rates[c],
      change: prev?.rates[c] ? +(now.rates[c] - prev.rates[c]).toFixed(4) : null,
    })),
  };
}

// ── Criptomonede (CoinGecko, fără cheie) ────────────────────────────────────
export async function crypto() {
  const j = await (await get('https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum&vs_currencies=usd&include_24hr_change=true')).json();
  return [
    j.bitcoin && { id: 'btc', label: 'Bitcoin', value: j.bitcoin.usd, unit: 'USD', change: j.bitcoin.usd_24h_change },
    j.ethereum && { id: 'eth', label: 'Ethereum', value: j.ethereum.usd, unit: 'USD', change: j.ethereum.usd_24h_change },
  ].filter(Boolean);
}

// ── Indici bursieri și mărfuri (Yahoo Finance, cu efort maxim) ──────────────
const SYMBOLS = [
  ['^GSPC', 'sp500', 'S&P 500', 'pct'],
  ['^IXIC', 'nasdaq', 'Nasdaq', 'pct'],
  ['^STOXX50E', 'stoxx', 'Euro Stoxx 50', 'pct'],
  ['GC=F', 'gold', 'Aur', 'USD'],
  ['BZ=F', 'brent', 'Petrol Brent', 'USD'],
];
export async function markets() {
  const out = [];
  for (const [sym, id, label, unit] of SYMBOLS) {
    try {
      const j = await (await get(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?range=5d&interval=1d`)).json();
      const res = j?.chart?.result?.[0], m = res?.meta;
      if (!m?.regularMarketPrice) continue;
      // închiderea din ziua de tranzacționare precedentă (nu cea de la începutul intervalului)
      const closes = (res.indicators?.quote?.[0]?.close || []).filter(v => v != null);
      const lastTs = res.timestamp?.[res.timestamp.length - 1];
      const sameDay = lastTs && m.regularMarketTime && Math.abs(m.regularMarketTime - lastTs) < 86400;
      const prev = m.previousClose || (closes.length >= 2 ? closes[sameDay ? closes.length - 2 : closes.length - 1] : null);
      out.push({ id, label, value: m.regularMarketPrice, unit: unit === 'pct' ? 'pts' : unit, change: prev ? ((m.regularMarketPrice - prev) / prev) * 100 : null });
    } catch {}
  }
  return out;
}

// ── Azi în istorie (Wikipedia) ──────────────────────────────────────────────
export async function onThisDay(date, translate) {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Bucharest', month: '2-digit', day: '2-digit' }).formatToParts(date);
  const mm = parts.find(p => p.type === 'month').value, dd = parts.find(p => p.type === 'day').value;
  const j = await (await get(`https://api.wikimedia.org/feed/v1/wikipedia/en/onthisday/selected/${mm}/${dd}`)).json();
  const ev = (j.selected || [])
    .filter(e => e.year && e.text)
    .sort((a, b) => a.year - b.year);
  // alegem 6 evenimente răspândite în timp
  const step = Math.max(1, Math.floor(ev.length / 6));
  const chosen = ev.filter((_, i) => i % step === 0).slice(0, 6).map(e => ({
    year: e.year,
    text: e.text,
    url: e.pages?.[0]?.content_urls?.desktop?.page || '',
  }));
  if (translate && chosen.length) {
    const tr = await translate(chosen.map(e => e.text));
    chosen.forEach((e, i) => { if (tr[i]) e.text = tr[i]; });
  }
  return chosen;
}
