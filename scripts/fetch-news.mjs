#!/usr/bin/env node
// ─────────────────────────────────────────────────────────────────────────────
//  MERIDIAN · colectorul de știri
//  Rulează la fiecare 6 ore (GitHub Actions) și scrie news.json.
//
//  node scripts/fetch-news.mjs                 → ediție nouă din surse live
//  node scripts/fetch-news.mjs --offline DIR   → test cu fluxuri salvate local (DIR/<nume-sursă>.xml)
//  Opțiuni: --out news.json  --now 2026-12-02T00:07:00Z  --no-extras
// ─────────────────────────────────────────────────────────────────────────────
import { readFile, writeFile } from 'node:fs/promises';
import { FEEDS, CATEGORIES, PER_CATEGORY, TOP_COUNT } from './sources.mjs';
import { parseFeed } from './lib/rss.mjs';
import { classify } from './lib/classify.mjs';
import { geolocate } from './lib/geo.mjs';
import { translateItems, translateTexts } from './lib/translate.mjs';
import * as extras from './lib/extras.mjs';

const args = process.argv.slice(2);
const opt = (name, def) => (args.includes(name) ? args[args.indexOf(name) + 1] : def);
const OFFLINE = opt('--offline', null);
const OUT = opt('--out', 'news.json');
const NOW = new Date(opt('--now', new Date().toISOString()));
const NO_EXTRAS = args.includes('--no-extras') || !!OFFLINE;
const INTERVAL_H = 6;
const SLOT_MINUTE = Number(process.env.SLOT_MINUTE ?? 7);   // minutul din cron (vezi workflow)
const MIN_PER_CAT = 6;

const BROWSER_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36 MeridianNews/1.0';

export const slug = s => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function hash(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return (h >>> 0).toString(36);
}

async function pool(list, n, fn) {
  const q = list.slice();
  await Promise.all(Array.from({ length: n }, async () => { while (q.length) await fn(q.shift()); }));
}

async function fetchFeed(feed) {
  if (OFFLINE) {
    try { return await readFile(`${OFFLINE}/${slug(feed.name)}.xml`, 'utf8'); } catch { return null; }
  }
  const res = await fetch(feed.url, {
    headers: { 'User-Agent': BROWSER_UA, Accept: 'application/rss+xml, application/atom+xml, application/xml;q=0.9, text/xml;q=0.8, */*;q=0.5' },
    signal: AbortSignal.timeout(20000),
    redirect: 'follow',
  });
  if (!res.ok) throw new Error('HTTP ' + res.status);
  const buf = await res.arrayBuffer();
  let text = new TextDecoder('utf-8').decode(buf);
  const enc = (res.headers.get('content-type') || '').match(/charset=([\w-]+)/i)?.[1] || text.slice(0, 200).match(/encoding=["']([\w-]+)/i)?.[1];
  if (enc && !/utf-?8/i.test(enc)) { try { text = new TextDecoder(enc).decode(buf); } catch {} }
  return text;
}

// ── Grupare: aceeași știre relatată de mai multe surse ─────────────────────
const STOP = new Set(('the a an and or but of to in on at for from by with as is are was were be been has have had it its this that these those into over after before about amid new says say said will would could can may might not no more than up down out off his her their they them he she we you our your who what when where why how which while also just than then there here first last year years week day days news live update updates latest report reports video watch'
).split(' '));

const NUM = { one: '1', two: '2', three: '3', four: '4', five: '5', six: '6', seven: '7', eight: '8', nine: '9', ten: '10', dozen: '12', hundred: '100', thousand: '1000', million: 'mn', millions: 'mn', billion: 'bn', billions: 'bn' };
function tokens(title) {
  return new Set(title.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/).map(w => NUM[w] || w)
    .filter(w => (/^\d+$|^mn$|^bn$/.test(w) || w.length > 2) && !STOP.has(w))
    .map(w => (w.length > 5 ? w.replace(/(ings|ing|ed|es|s)$/, '') : w).slice(0, 5)));
}
function similarity(a, b) {
  let inter = 0;
  for (const x of a) if (b.has(x)) inter++;
  return { j: inter / ((a.size + b.size - inter) || 1), inter };
}

function sameStory(a, b) {
  const { j, inter } = similarity(a, b);
  const overlap = inter / (Math.min(a.size, b.size) || 1);
  return j >= 0.34 || (inter >= 4 && j >= 0.22) || (inter >= 3 && overlap >= 0.33 && j >= 0.18);
}

function cluster(items) {
  const clusters = [];
  const sorted = items.slice().sort((a, b) => b.w - a.w || a.ageH - b.ageH);
  for (const it of sorted) {
    it.tok = tokens(it.title);
    let home = null;
    for (const c of clusters) {
      if (c.links.has(it.link)) { home = c; break; }
      if (sameStory(it.tok, c.tok)) { home = c; break; }
    }
    if (home) { home.members.push(it); home.links.add(it.link); }
    else clusters.push({ tok: it.tok, members: [it], links: new Set([it.link]) });
  }
  return clusters;
}

function scoreCluster(c) {
  const m = c.members;
  const sources = [...new Set(m.map(x => x.source))];
  const lead = m.slice().sort((a, b) => (b.w + (b.image ? 0.5 : 0) - b.ageH / 48) - (a.w + (a.image ? 0.5 : 0) - a.ageH / 48))[0];
  const freshest = Math.min(...m.map(x => x.ageH));
  const score = lead.w
    + 3 * Math.log2(1 + sources.length)
    + 4 * Math.exp(-freshest / 20)
    + Math.min(2, lead.strength / 5)
    + (lead.image ? 0.6 : 0);
  const related = [];
  const seen = new Set([lead.source]);
  for (const x of m) if (!seen.has(x.source)) { seen.add(x.source); related.push({ source: x.source, url: x.link }); }
  return {
    id: hash(lead.link),
    cat: lead.cat,
    title: lead.title,
    summary: lead.summary,
    url: lead.link,
    source: lead.source,
    published: lead.date.toISOString(),
    image: lead.image || '',
    coverage: sources.length,
    related: related.slice(0, 6),
    geo: lead.geo ? { name: geolocate(lead.title)?.name || 'Epicentru', ...lead.geo } : (geolocate(lead.title, lead.summary) || m.map(x => geolocate(x.title)).find(Boolean) || null),
    lang: lead.lang,
    score: +score.toFixed(2),
  };
}

function nextSlot(from) {
  const t = new Date(from);
  t.setUTCSeconds(0, 0);
  for (let i = 0; i < 60 * 24; i++) {
    t.setUTCMinutes(t.getUTCMinutes() + 1);
    if (t.getUTCHours() % INTERVAL_H === 0 && t.getUTCMinutes() === SLOT_MINUTE && t - from > 30 * 60e3) return t;
  }
  return new Date(+from + INTERVAL_H * 3600e3);
}

// Recenzii, jocuri, rubrici: nu sunt știri
const SKIP = /\breview\s*[–—-]|^(quiz|crossword|wordle|horoscope|podcast)\b|\bas it happened\b|^watch:|^video:|\bin pictures\b|\bphotos? of the (day|week)\b/i;

// USGS: „M 6.1 - 45 km SSW of Adak, Alaska" → titlu lizibil
function quakeTitle(t) {
  const m = t.match(/^M\s*([\d.]+)\s*-\s*(.+)$/i);
  return m ? `Earthquake of magnitude ${m[1]}: ${m[2]}` : t;
}

async function main() {
  console.log(`Meridian · ediția ${NOW.toISOString()} ${OFFLINE ? '(offline)' : ''}`);
  const raw = [];
  const report = [];
  let parsed = 0;

  await pool(FEEDS, 8, async feed => {
    try {
      const xml = await fetchFeed(feed);
      if (xml == null) return;
      const items = parseFeed(xml).slice(0, 30);
      parsed += items.length;
      let kept = 0;
      for (const it of items) {
        if (SKIP.test(it.title)) continue;
        if (/usgs/i.test(feed.url)) {
          const depth = it.summary.match(/Depth\s*([\d.]+\s*km)/i)?.[1];
          it.title = quakeTitle(it.title);
          it.summary = `Significant earthquake recorded by the US Geological Survey.${depth ? ' Depth: ' + depth + '.' : ''}`;
        }
        const date = it.date || new Date(+NOW - 6 * 3600e3);
        const ageH = (NOW - date) / 3600e3;
        if (ageH > (feed.maxAge || 48) || ageH < -3) continue;
        const c = classify(it, feed.cat);
        if (!c) continue;
        raw.push({ ...it, date, ageH: Math.max(0, ageH), cat: c.cat, strength: c.strength, source: feed.name, w: feed.w, lang: feed.lang || 'en' });
        kept++;
      }
      report.push({ name: feed.name, ok: true, items: items.length, kept });
    } catch (e) {
      report.push({ name: feed.name, ok: false, error: e.message });
    }
  });

  const ok = report.filter(r => r.ok);
  console.log(`→ ${ok.length}/${report.length} surse au răspuns, ${parsed} articole citite, ${raw.length} păstrate`);
  for (const r of report.filter(r => !r.ok)) console.log(`  ✗ ${r.name}: ${r.error}`);

  const clusters = cluster(raw).map(scoreCluster);

  // Selecția pe categorii
  const byCat = Object.fromEntries(CATEGORIES.map(c => [c.id, []]));
  for (const s of clusters.sort((a, b) => b.score - a.score)) {
    if (byCat[s.cat] && byCat[s.cat].length < PER_CATEGORY) byCat[s.cat].push(s);
  }

  const selectedUrls = () => Object.values(byCat).flat().flatMap(x => [x.url, ...(x.related || []).map(r => r.url)]);

  // Completăm categoriile sărace cu știri recente din ediția precedentă
  let previous = null;
  try { previous = JSON.parse(await readFile(OUT, 'utf8')); } catch {}
  if (previous?.items && !previous.demo) {          // ediția demonstrativă nu se reportează
    for (const cat of Object.keys(byCat)) {
      if (byCat[cat].length >= MIN_PER_CAT) continue;
      const have = new Set(byCat[cat].map(x => x.id));
      const urls = new Set(selectedUrls());
      const titles = byCat[cat].map(x => tokens(x.titleOriginal || x.title));
      for (const p of previous.items.filter(p => p.cat === cat)) {
        if (byCat[cat].length >= MIN_PER_CAT) break;
        const age = (NOW - new Date(p.published)) / 3600e3;
        if (have.has(p.id) || urls.has(p.url) || age > 72) continue;
        const tk = tokens(p.titleOriginal || p.title);
        if (titles.some(t => sameStory(t, tk))) continue;
        byCat[cat].push({ ...p, carried: true, score: +(p.score * 0.8).toFixed(2) });
      }
    }
  }

  const selected = Object.values(byCat).flat();
  if (selected.length < Number(process.env.MIN_TOTAL ?? 12)) {
    console.error(`✗ Prea puține știri (${selected.length}). Păstrez ediția precedentă.`);
    process.exit(1);
  }

  // Cele mai importante: scor + greutatea temei, cel mult 2 pe categorie
  const BOOST = { razboi: 1.12, politica: 1.08, financiar: 1.04, sanatate: 1, stiinta: 0.98, geografie: 0.98, tehnologie: 0.96, spatiu: 0.94, istorie: 0.9 };
  const perCat = {};
  const top = selected
    .filter(s => !s.carried && (NOW - new Date(s.published)) / 3600e3 < 36)
    .sort((a, b) => b.score * (BOOST[b.cat] || 1) - a.score * (BOOST[a.cat] || 1))
    .filter(s => (perCat[s.cat] = (perCat[s.cat] || 0) + 1) <= 2)
    .slice(0, TOP_COUNT)
    .map(s => s.id);

  // Informații suplimentare
  const extra = {};
  if (!NO_EXTRAS) {
    const tasks = {
      fx: () => extras.bnr(),
      crypto: () => extras.crypto(),
      markets: () => extras.markets(),
      onThisDay: () => extras.onThisDay(NOW, translateTexts),
    };
    for (const [k, fn] of Object.entries(tasks)) {
      try { extra[k] = await fn(); } catch (e) { console.warn(`  ! ${k}: ${e.message}`); if (previous?.extras?.[k]) extra[k] = previous.extras[k]; }
    }
  }

  // Traducere (doar știrile noi)
  const fresh = selected.filter(s => !s.carried);
  const translation = OFFLINE ? 'off' : await translateItems(fresh);

  const sourcesUsed = new Set(selected.flatMap(s => [s.source, ...(s.related || []).map(r => r.source)]));
  const data = {
    version: 1,
    generatedAt: NOW.toISOString(),
    nextUpdateAt: nextSlot(NOW).toISOString(),
    intervalHours: INTERVAL_H,
    translation,
    stats: {
      feeds: report.length,
      feedsOk: ok.length,
      articles: parsed,
      stories: clusters.length,
      selected: selected.length,
      sources: sourcesUsed.size,
      places: new Set(selected.map(s => s.geo?.name).filter(Boolean)).size,
    },
    categories: CATEGORIES,
    top,
    items: selected.map(({ tok, ...s }) => s),
    extras: extra,
    sources: FEEDS.map(f => f.name),
  };
  await writeFile(OUT, JSON.stringify(data));
  console.log(`✓ ${OUT}: ${selected.length} știri, ${top.length} principale, traducere: ${translation}`);
}

main().catch(e => { console.error(e); process.exit(1); });
