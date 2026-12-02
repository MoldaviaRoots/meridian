// Traducere în română.
//  1) Dacă există ANTHROPIC_API_KEY sau OPENAI_API_KEY: traducere + rezumat de calitate cu AI.
//  2) Altfel: traducere automată gratuită (Google Translate, punct de acces public).
//  3) TRANSLATE=off: știrile rămân în limba originală.

const UA = 'Mozilla/5.0 (compatible; MeridianNews/1.0)';
const sleep = ms => new Promise(r => setTimeout(r, ms));

// ── Traducere gratuită ─────────────────────────────────────────────────────
async function gtx(text, to = 'ro', attempt = 0) {
  const res = await fetch(`https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${to}&dt=t`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8', 'User-Agent': UA },
    body: 'q=' + encodeURIComponent(text),
    signal: AbortSignal.timeout(20000),
  });
  if ((res.status === 429 || res.status >= 500) && attempt < 3) { await sleep(3000 * (attempt + 1)); return gtx(text, to, attempt + 1); }
  if (!res.ok) throw new Error('gtx ' + res.status);
  const data = await res.json();
  return (data?.[0] || []).map(seg => seg?.[0] || '').join('');
}

async function translateFree(texts) {
  const out = texts.slice();
  const SEP = '\n¶\n';
  // pachete de ~3500 de caractere
  const batches = [];
  let cur = [], len = 0;
  texts.forEach((t, i) => {
    if (!t) return;
    if (len + t.length > 3500 && cur.length) { batches.push(cur); cur = []; len = 0; }
    cur.push(i); len += t.length + SEP.length;
  });
  if (cur.length) batches.push(cur);

  for (const b of batches) {
    try {
      const joined = b.map(i => texts[i].replace(/¶/g, '')).join(SEP);
      const tr = await gtx(joined);
      const parts = tr.split(/\s*¶\s*/);
      if (parts.length === b.length) b.forEach((i, k) => { out[i] = parts[k].trim() || texts[i]; });
      else {
        // separatorul s-a pierdut: traducem pe rând
        for (const i of b) { try { out[i] = (await gtx(texts[i])).trim() || texts[i]; } catch {} await sleep(150); }
      }
    } catch (e) {
      console.warn('  ! traducere eșuată pentru un pachet:', e.message);
    }
    await sleep(300);
  }
  return out;
}

// ── Traducere și rezumat cu AI ─────────────────────────────────────────────
const PROMPT = items => `Ești redactor la un site de știri în limba română. Pentru fiecare știre de mai jos:
- tradu titlul în română, natural și jurnalistic, fără clickbait (max. 110 caractere);
- scrie un rezumat în română de 1–2 propoziții (max. 260 de caractere), doar pe baza textului primit, fără a adăuga fapte.
Păstrează numele proprii, cifrele și citatele exacte. Răspunde DOAR cu un tablou JSON: [{"i":0,"t":"titlu","s":"rezumat"}, …]

${JSON.stringify(items.map((it, i) => ({ i, title: it.title, text: it.summary })))}`;

async function askAI(prompt) {
  if (process.env.ANTHROPIC_API_KEY) {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        model: process.env.AI_MODEL || 'claude-haiku-5-5',
        max_tokens: 8000,
        messages: [{ role: 'user', content: prompt }],
      }),
      signal: AbortSignal.timeout(120000),
    });
    if (!res.ok) throw new Error('Anthropic ' + res.status + ' ' + (await res.text()).slice(0, 200));
    const j = await res.json();
    return j.content?.map(c => c.text || '').join('') || '';
  }
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + process.env.OPENAI_API_KEY, 'content-type': 'application/json' },
    body: JSON.stringify({
      model: process.env.AI_MODEL || 'gpt-5-mini',
      messages: [{ role: 'user', content: prompt }],
    }),
    signal: AbortSignal.timeout(120000),
  });
  if (!res.ok) throw new Error('OpenAI ' + res.status + ' ' + (await res.text()).slice(0, 200));
  const j = await res.json();
  return j.choices?.[0]?.message?.content || '';
}

async function translateAI(items) {
  const done = new Set();
  for (let k = 0; k < items.length; k += 20) {
    const chunk = items.slice(k, k + 20);
    try {
      const text = await askAI(PROMPT(chunk));
      const arr = JSON.parse(text.slice(text.indexOf('['), text.lastIndexOf(']') + 1));
      for (const r of arr) {
        const it = chunk[r.i];
        if (!it || !r.t) continue;
        it.titleOriginal = it.title;
        it.title = String(r.t).trim();
        if (r.s) it.summary = String(r.s).trim();
        it.translated = 'ai';
        done.add(it);
      }
    } catch (e) {
      console.warn('  ! AI: pachet netradus —', e.message);
    }
  }
  return items.filter(it => !done.has(it));       // ce a rămas netradus
}

export async function translateItems(items) {
  const mode = (process.env.TRANSLATE || 'auto').toLowerCase();
  const todo = items.filter(it => (it.lang || 'en') !== 'ro');
  if (mode === 'off' || !todo.length) return 'off';

  let rest = todo;
  let used = 'free';
  if (mode !== 'free' && (process.env.ANTHROPIC_API_KEY || process.env.OPENAI_API_KEY)) {
    console.log(`→ Traduc ${todo.length} știri cu AI…`);
    rest = await translateAI(todo);
    used = 'ai';
  }
  if (rest.length) {
    console.log(`→ Traduc gratuit ${rest.length} știri…`);
    const texts = rest.flatMap(it => [it.title, it.summary || '']);
    const tr = await translateFree(texts);
    rest.forEach((it, k) => {
      const t = tr[k * 2], s = tr[k * 2 + 1];
      if (t && t !== it.title) { it.titleOriginal = it.title; it.title = t; it.translated = 'auto'; }
      if (s) it.summary = s;
    });
  }
  return used;
}

// Traducere simplă a unei liste de texte (folosită pentru „Azi în istorie")
export async function translateTexts(texts) {
  if ((process.env.TRANSLATE || 'auto').toLowerCase() === 'off') return texts;
  try { return await translateFree(texts); } catch { return texts; }
}
