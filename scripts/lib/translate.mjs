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

// ── Pregătirea textului englezesc, ca traducerea gratuită să iasă mai curată ──
const GLOSSARY = [
  [/\bG\.?O\.?P\.?(?=\s|$|[,:;'’])/g, 'Republican'],
  [/\bthe Fed\b/g, 'the Federal Reserve'],
  [/\bFed\b(?=\s+(?:chair|officials|governor|rate|cuts|holds|raises|says|minutes))/g, 'Federal Reserve'],
  [/^House (?!of\b)(?=[A-Z][a-z]+s\b)/, 'US House of Representatives '],
  [/^(Live|LIVE|Watch|Video|Analysis|Opinion|Explainer)\s*[:|–-]\s*/, ''],
  [/\s+[–—-]\s+as it happened$/i, ''],
  [/\s*\|\s*[^|]{2,40}$/, ''],                       // „… | Nume publicație"
];
// U.S. → US, F.D.A. → FDA (stilul NYT derutează traducătorul)
const undot = t => t.replace(/\b(?:[A-Z]\.){2,}(?![a-z])/g, m => m.replace(/\./g, ''));

// Titlurile „Title Case" (NYT, NASA…) se traduc prost: le trecem în stil propoziție,
// lăsând cu majusculă doar cuvintele care nu apar niciodată scrise cu literă mică (nume proprii).
const COMMON = ('a about above across act action add after again against age ago agree ahead aid aim air all allow almost alone along already also although always among amid and announce another answer any anyone appear area arms army around arrest as ask at attack attempt avoid away back bad ban base battle be beat become been before begin behind being believe below best better between big bill blame block body border both break bring build but buy by call can car care case cause chance change charge chief child choose city claim clear close come comes coming concern continue control cost could count country crash crisis cross cut cuts danger day deal death debate decide decision defeat defend deny despite die dies different do does down draw drive drop during early ease economy effort election elected end ends enter even ever every face fail fall falls family far fast fear fight file files final find fire first fly for force form former found free from full fund future gain game get give go goes good grow growth guide half hand hard has have head hear heart help her here high him his hit hits hold holds home hope hospital how huge if in into is it its job join just keep key kill kills killed know land large last late law lead leader leaders leave left less let life light like line little live local long look lose loss lost low made major make makes many mark may more most move moves much must name names near need never new news next no not now of off offer on once one only open or order other our out over own part pass passes pay people plan plans play police power price push put raise raises rate reach ready record reject remain report rescue return reveal rise rises risk role rule run runs safe said save say says search see seek seen sell send set sets shift shot should show shows side sign since slow small so some soon speak split stand start stay step still stop strike strikes study such support take takes talk talks tell than that the their them then there these they this those threat through to top toward trade trial try turn under until up urge urges use very victory vote wait want war warn warns was watch way we week well were what when where which while who why will win with without woman women work world would year years yet young bank house board peace state black white front press office court provide biology encryption closer agents shop century cars making prime defying advance advances removes poised remembered investigating refuses testify convenes held starts sinks buys cracked used getting hardly crossed ally watchdog'
).split(' ');
function buildVocab(items) {
  const lower = new Set(COMMON);
  for (const it of items) for (const w of `${it.summary || ''} ${it.title}`.match(/\b[a-z][a-z'’-]+\b/g) || []) lower.add(w);
  return lower;
}
// Nume compuse care trebuie să rămână cu majuscule
const NAMES = /\b(West Bank|White House|Black Friday|Board of Peace|Prime Minister|Supreme Court|Federal Reserve|Wall Street|Middle East|Red Sea|Black Sea|Islamic State|European Union|European Commission|United Nations|Security Council|North Korea|South Korea|New York|Silicon Valley|Hong Kong|Gaza Strip|Strait of Hormuz|World Cup|Nobel Prize|Space Station|Milky Way|Big Tech|Bank of England|Bank of Japan|House of Commons|House of Representatives|Senate Majority Leader|Epstein Files|Air Force|Navy SEALs?|Health Care|Social Security)\b/g;
function sentenceCase(title, vocab) {
  const words = title.replace(NAMES, m => m === 'Health Care' ? 'health care' : m.replace(/ /g, '\u00a0')).split(/( +)/);
  const caps = words.filter(w => /^[A-Z][a-z]{2,}/.test(w)).length;
  const long = words.filter(w => /^[A-Za-z]{3,}/.test(w)).length;
  if (!long || caps / long < 0.6) return title;
  let first = true;
  return words.map(w => {
    if (/^\s+$/.test(w) || !w) return w;
    const core = w.replace(/^[^A-Za-z]+|[^A-Za-z'’-]+$/g, '');
    const lower = !first && /^[A-Z][a-z'’-]+$/.test(core) && vocab.has(core.toLowerCase());
    first = /[:?!.]$/.test(w);                          // după două puncte, cuvântul următor rămâne cu majusculă
    return lower ? w.replace(core, core.toLowerCase()) : w;
  }).join('').replace(/\u00a0/g, ' ');
}
export function prepare(items) {
  const vocab = buildVocab(items);
  for (const it of items) {
    let t = undot(it.title);
    for (const [re, rep] of GLOSSARY) t = t.replace(re, rep);
    it._src = sentenceCase(t, vocab);
    let s = undot(it.summary || '');
    for (const [re, rep] of GLOSSARY.slice(0, 3)) s = s.replace(re, rep);
    it._srcSummary = s;
  }
}

// ── Finisarea textului românesc ──
export function polish(t = '') {
  return t
    .replace(/ş/g, 'ș').replace(/ţ/g, 'ț').replace(/Ş/g, 'Ș').replace(/Ţ/g, 'Ț')   // diacritice corecte (virgulă, nu sedilă)
    .replace(/[“"]([^“”"]+)[”"]/g, '„$1”')                                          // ghilimele românești
    .replace(/, ([A-ZĂÂÎȘȚ])([a-zăâîșț]+(?:ând|ind))\b/g, (m, c, r) => ', ' + c.toLowerCase() + r)   // „…, Sfidând” → „…, sfidând”
    .replace(/\s+([,.;:!?])/g, '$1')
    .replace(/\s{2,}/g, ' ')
    .replace(/^./, c => c.toUpperCase())
    .trim();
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
    prepare(rest);
    const texts = rest.flatMap(it => [it._src, it._srcSummary]);
    const tr = await translateFree(texts);
    rest.forEach((it, k) => {
      const t = tr[k * 2], s = tr[k * 2 + 1];
      if (t && t !== it._src) { it.titleOriginal = it.title; it.title = polish(t); it.translated = 'auto'; }
      if (s && s !== it._srcSummary) it.summary = polish(s);
      delete it._src; delete it._srcSummary;
    });
  }
  return used;
}

// Traducere simplă a unei liste de texte (folosită pentru „Azi în istorie")
export async function translateTexts(texts) {
  if ((process.env.TRANSLATE || 'auto').toLowerCase() === 'off') return texts;
  try { return (await translateFree(texts)).map(polish); } catch { return texts; }
}
