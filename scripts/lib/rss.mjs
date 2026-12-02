// Parser RSS 2.0 / RDF / Atom fără dependențe. Tolerant la fluxuri imperfecte.

const NAMED = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', hellip: '…', mdash: '—', ndash: '–',
  rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', laquo: '«', raquo: '»', bull: '•', middot: '·',
  eacute: 'é', egrave: 'è', aacute: 'á', agrave: 'à', oacute: 'ó', uacute: 'ú', iacute: 'í', ntilde: 'ñ',
  ouml: 'ö', uuml: 'ü', auml: 'ä', szlig: 'ß', ccedil: 'ç', copy: '©', reg: '®', trade: '™', euro: '€', pound: '£',
};

export function decodeEntities(s = '') {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
    if (e[0] === '#') {
      const code = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      try { return Number.isFinite(code) ? String.fromCodePoint(code) : m; } catch { return m; }
    }
    const v = NAMED[e.toLowerCase()];
    return v ?? m;
  });
}

const unCdata = (s = '') => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1');

export function stripHtml(html = '') {
  // unele fluxuri trimit HTML-ul codat (&lt;p&gt;…): îl decodăm întâi
  if (/&lt;\/?[a-z]/i.test(html)) html = decodeEntities(html);
  return decodeEntities(
    html
      .replace(/<(script|style|figure|figcaption)[\s\S]*?<\/\1>/gi, ' ')
      .replace(/<br\s*\/?>/gi, ' ')
      .replace(/<\/p>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
  ).replace(/\s+/g, ' ').trim();
}

function tag(block, names) {
  for (const n of names) {
    const re = new RegExp(`<${n}(?:\\s[^>]*)?>([\\s\\S]*?)</${n}>`, 'i');
    const m = block.match(re);
    if (m && m[1].trim()) return unCdata(m[1]).trim();
  }
  return '';
}

function attr(tagText, name) {
  const m = tagText.match(new RegExp(`\\s${name}\\s*=\\s*("([^"]*)"|'([^']*)')`, 'i'));
  return m ? decodeEntities(m[2] ?? m[3] ?? '') : '';
}

function allTags(block, name) {
  const re = new RegExp(`<${name}\\b[^>]*>`, 'gi');
  return block.match(re) || [];
}

function pickLink(block) {
  // Atom: <link rel="alternate" href="…"/>
  const links = allTags(block, 'link').filter(t => /href=/i.test(t));
  if (links.length) {
    const alt = links.find(t => !/rel=/i.test(t) || /rel=["']alternate["']/i.test(t)) || links[0];
    const href = attr(alt, 'href');
    if (href) return href;
  }
  const orig = tag(block, ['feedburner:origLink']);
  if (orig) return decodeEntities(orig);
  const l = tag(block, ['link']);
  if (l && /^https?:/i.test(l.trim())) return decodeEntities(l.trim());
  const guid = block.match(/<guid[^>]*>([\s\S]*?)<\/guid>/i);
  if (guid && /^https?:/i.test(unCdata(guid[1]).trim())) return decodeEntities(unCdata(guid[1]).trim());
  return '';
}

function upgradeImage(url) {
  if (!url) return '';
  let u = decodeEntities(url.trim());
  if (u.startsWith('//')) u = 'https:' + u;
  u = u.replace(/^http:\/\//i, 'https://');
  // BBC livrează miniaturi de 240px: cerem 800px
  u = u.replace(/(ichef\.bbci\.co\.uk\/(?:news|ace\/standard)\/)\d+(\/)/, '$1800$2');
  return /^https:\/\//i.test(u) ? u : '';
}

function pickImage(block, htmlBodies) {
  const cands = [];
  for (const t of [...allTags(block, 'media:content'), ...allTags(block, 'media:thumbnail')]) {
    const url = attr(t, 'url');
    const type = attr(t, 'type');
    const medium = attr(t, 'medium');
    if (!url) continue;
    if (type && !/^image\//i.test(type)) continue;
    if (medium && medium !== 'image') continue;
    if (/\.(mp4|mp3|m3u8|webm)(\?|$)/i.test(url)) continue;
    cands.push({ url, w: parseInt(attr(t, 'width')) || (t.startsWith('<media:thumbnail') ? 300 : 600) });
  }
  for (const t of allTags(block, 'enclosure')) {
    const url = attr(t, 'url');
    if (url && /^image\//i.test(attr(t, 'type') || 'image/')) cands.push({ url, w: 500 });
  }
  const itImg = block.match(/<image[^>]*>\s*(?:<url>)?\s*(https?:[^<\s]+)/i);
  if (itImg) cands.push({ url: itImg[1], w: 400 });
  if (!cands.length) {
    for (const h of htmlBodies) {
      const m = decodeEntities(h).match(/<img[^>]+src=["']([^"']+)["']/i);
      if (m && !/(pixel|feedburner|tracking|1x1|spacer|emoji)/i.test(m[1])) { cands.push({ url: m[1], w: 300 }); break; }
    }
  }
  cands.sort((a, b) => b.w - a.w);
  for (const c of cands) { const u = upgradeImage(c.url); if (u) return u; }
  return '';
}

function parseDate(s) {
  if (!s) return null;
  const d = new Date(s.trim());
  return Number.isNaN(d.getTime()) ? null : d;
}

export function parseFeed(xml) {
  const blocks = xml.match(/<item\b[\s\S]*?<\/item>/gi) || xml.match(/<entry\b[\s\S]*?<\/entry>/gi) || [];
  const items = [];
  for (const b of blocks) {
    const title = stripHtml(tag(b, ['title']));
    const link = pickLink(b);
    if (!title || !link) continue;
    const rawDesc = tag(b, ['description', 'summary', 'media:description']);
    const rawContent = tag(b, ['content:encoded', 'content']);
    let summary = stripHtml(rawDesc || rawContent);
    if (summary.toLowerCase().startsWith(title.toLowerCase())) summary = summary.slice(title.length).replace(/^[\s:–—-]+/, '');
    summary = summary.replace(/\s*(Continue reading|Read more|The post .* appeared first on).*$/i, '').trim();
    const date = parseDate(tag(b, ['pubDate', 'dc:date', 'published', 'updated', 'a10:updated', 'dc:created']));
    const point = tag(b, ['georss:point']);
    let geo = null;
    if (point) {
      const [lat, lon] = point.split(/\s+/).map(Number);
      if (Number.isFinite(lat) && Number.isFinite(lon)) geo = { lat, lon };
    }
    items.push({
      title,
      link,
      summary: clip(summary, 320),
      date,
      image: pickImage(b, [rawDesc, rawContent]),
      geo,
    });
  }
  return items;
}

export function clip(s, n) {
  if (!s || s.length <= n) return s || '';
  const cut = s.slice(0, n);
  const i = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('! '), cut.lastIndexOf('? '));
  if (i > n * 0.55) return cut.slice(0, i + 1);
  return cut.slice(0, cut.lastIndexOf(' ')).replace(/[,;:\s]+$/, '') + '…';
}
