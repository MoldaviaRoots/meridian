// ─────────────────────────────────────────────────────────────────────────────
//  MERIDIAN · Sursele de știri
//  Poți adăuga sau șterge surse liniștit: o sursă care nu răspunde este sărită,
//  restul ediției se construiește normal.
//
//  name    – numele afișat al publicației
//  url     – adresa fluxului RSS / Atom
//  cat     – categoria: una din CATEGORIES de mai jos,
//            sau "auto" (se clasifică după cuvinte cheie: pentru fluxuri generale)
//  w       – autoritatea sursei (1–3). Contează la scor.
//  maxAge  – câte ore înapoi acceptăm articole (implicit 48)
//  lang    – limba fluxului (implicit "en"); "ro" nu se mai traduce
// ─────────────────────────────────────────────────────────────────────────────

export const CATEGORIES = [
  { id: 'razboi',     name: 'Război & securitate' },
  { id: 'politica',   name: 'Politică' },
  { id: 'financiar',  name: 'Financiar' },
  { id: 'stiinta',    name: 'Știință' },
  { id: 'sanatate',   name: 'Sănătate' },
  { id: 'geografie',  name: 'Geografie & planetă' },
  { id: 'istorie',    name: 'Istorie & arheologie' },
  { id: 'tehnologie', name: 'Tehnologie & AI' },
  { id: 'spatiu',     name: 'Spațiu' },
];

export const FEEDS = [
  // ── Lume (clasificate automat în război / politică / financiar …) ─────────
  { name: 'BBC News',            url: 'https://feeds.bbci.co.uk/news/world/rss.xml', cat: 'auto', w: 3 },
  { name: 'The Guardian',        url: 'https://www.theguardian.com/world/rss', cat: 'auto', w: 3 },
  { name: 'The New York Times',  url: 'https://rss.nytimes.com/services/xml/rss/nyt/World.xml', cat: 'auto', w: 3 },
  { name: 'Al Jazeera',          url: 'https://www.aljazeera.com/xml/rss/all.xml', cat: 'auto', w: 2.6 },
  { name: 'Deutsche Welle',      url: 'https://rss.dw.com/rdf/rss-en-all', cat: 'auto', w: 2.6 },
  { name: 'France 24',           url: 'https://www.france24.com/en/rss', cat: 'auto', w: 2.5 },
  { name: 'NPR',                 url: 'https://feeds.npr.org/1004/rss.xml', cat: 'auto', w: 2.5 },
  { name: 'Euronews',            url: 'https://www.euronews.com/rss?format=mrss&level=theme&name=news', cat: 'auto', w: 2.3 },

  // ── Război & securitate ──────────────────────────────────────────────────
  { name: 'The Guardian · Ucraina', url: 'https://www.theguardian.com/world/ukraine/rss', cat: 'razboi', w: 2.7 },
  { name: 'The Guardian · Orientul Mijlociu', url: 'https://www.theguardian.com/world/middleeast/rss', cat: 'auto', w: 2.7 },
  { name: 'Defense News',        url: 'https://www.defensenews.com/arc/outboundfeeds/rss/?outputType=xml', cat: 'razboi', w: 2.2 },
  { name: 'Breaking Defense',    url: 'https://breakingdefense.com/feed/', cat: 'razboi', w: 2 },

  // ── Politică ─────────────────────────────────────────────────────────────
  { name: 'Politico Europe',     url: 'https://www.politico.eu/feed/', cat: 'politica', w: 2.5 },
  { name: 'NYT Politics',        url: 'https://rss.nytimes.com/services/xml/rss/nyt/Politics.xml', cat: 'politica', w: 2.6 },
  { name: 'BBC Politics',        url: 'https://feeds.bbci.co.uk/news/politics/rss.xml', cat: 'politica', w: 2.3 },
  { name: 'Euractiv',            url: 'https://www.euractiv.com/feed/', cat: 'politica', w: 2 },

  // ── Financiar ────────────────────────────────────────────────────────────
  { name: 'BBC Business',        url: 'https://feeds.bbci.co.uk/news/business/rss.xml', cat: 'financiar', w: 2.8 },
  { name: 'NYT Business',        url: 'https://rss.nytimes.com/services/xml/rss/nyt/Business.xml', cat: 'financiar', w: 2.8 },
  { name: 'The Guardian · Business', url: 'https://www.theguardian.com/business/rss', cat: 'financiar', w: 2.6 },
  { name: 'CNBC',                url: 'https://www.cnbc.com/id/100003114/device/rss/rss.html', cat: 'financiar', w: 2.4 },
  { name: 'MarketWatch',         url: 'https://feeds.content.dowjones.io/public/rss/mw_topstories', cat: 'financiar', w: 2.3 },
  { name: 'Yahoo Finance',       url: 'https://finance.yahoo.com/news/rssindex', cat: 'financiar', w: 2 },

  // ── Știință ──────────────────────────────────────────────────────────────
  { name: 'Nature',              url: 'https://www.nature.com/nature.rss', cat: 'stiinta', w: 3, maxAge: 96 },
  { name: 'NYT Science',         url: 'https://rss.nytimes.com/services/xml/rss/nyt/Science.xml', cat: 'stiinta', w: 2.8 },
  { name: 'BBC Science',         url: 'https://feeds.bbci.co.uk/news/science_and_environment/rss.xml', cat: 'stiinta', w: 2.8 },
  { name: 'The Guardian · Știință', url: 'https://www.theguardian.com/science/rss', cat: 'stiinta', w: 2.6 },
  { name: 'New Scientist',       url: 'https://www.newscientist.com/feed/home/', cat: 'stiinta', w: 2.4 },
  { name: 'Quanta Magazine',     url: 'https://www.quantamagazine.org/feed/', cat: 'stiinta', w: 2.4, maxAge: 168 },
  { name: 'ScienceDaily',        url: 'https://www.sciencedaily.com/rss/top/science.xml', cat: 'stiinta', w: 2.1, maxAge: 72 },
  { name: 'Phys.org',            url: 'https://phys.org/rss-feed/', cat: 'stiinta', w: 1.9 },

  // ── Sănătate ─────────────────────────────────────────────────────────────
  { name: 'BBC Health',          url: 'https://feeds.bbci.co.uk/news/health/rss.xml', cat: 'sanatate', w: 2.8 },
  { name: 'NYT Health',          url: 'https://rss.nytimes.com/services/xml/rss/nyt/Health.xml', cat: 'sanatate', w: 2.8 },
  { name: 'OMS',                 url: 'https://www.who.int/rss-feeds/news-english.xml', cat: 'sanatate', w: 2.7, maxAge: 120 },
  { name: 'STAT',                url: 'https://www.statnews.com/feed/', cat: 'sanatate', w: 2.3 },
  { name: 'ScienceDaily · Sănătate', url: 'https://www.sciencedaily.com/rss/health_medicine.xml', cat: 'sanatate', w: 2, maxAge: 72 },
  { name: 'Medical Xpress',      url: 'https://medicalxpress.com/rss-feed/', cat: 'sanatate', w: 1.8 },

  // ── Geografie & planetă ──────────────────────────────────────────────────
  { name: 'USGS · Cutremure',    url: 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/significant_week.atom', cat: 'geografie', w: 2.4, maxAge: 168 },
  { name: 'NASA Earth Observatory', url: 'https://earthobservatory.nasa.gov/feeds/earth-observatory.rss', cat: 'geografie', w: 2.4, maxAge: 168 },
  { name: 'The Guardian · Mediu', url: 'https://www.theguardian.com/environment/rss', cat: 'geografie', w: 2.5 },
  { name: 'Carbon Brief',        url: 'https://www.carbonbrief.org/feed/', cat: 'geografie', w: 2, maxAge: 96 },
  { name: 'ScienceDaily · Pământ', url: 'https://www.sciencedaily.com/rss/earth_climate.xml', cat: 'geografie', w: 2, maxAge: 72 },
  { name: 'Phys.org · Pământ',   url: 'https://phys.org/rss-feed/earth-news/', cat: 'geografie', w: 1.8 },

  // ── Istorie & arheologie ─────────────────────────────────────────────────
  { name: 'The Guardian · Arheologie', url: 'https://www.theguardian.com/science/archaeology/rss', cat: 'istorie', w: 2.6, maxAge: 168 },
  { name: 'Smithsonian',         url: 'https://www.smithsonianmag.com/rss/history/', cat: 'istorie', w: 2.3, maxAge: 168 },
  { name: 'Archaeology Magazine', url: 'https://archaeology.org/feed/', cat: 'istorie', w: 2.2, maxAge: 168 },
  { name: 'HistoryExtra',        url: 'https://www.historyextra.com/feed/', cat: 'istorie', w: 2, maxAge: 168 },
  { name: 'ScienceDaily · Arheologie', url: 'https://www.sciencedaily.com/rss/fossils_ruins/archaeology.xml', cat: 'istorie', w: 2, maxAge: 168 },

  // ── Tehnologie & AI ──────────────────────────────────────────────────────
  { name: 'MIT Technology Review', url: 'https://www.technologyreview.com/feed/', cat: 'tehnologie', w: 2.5, maxAge: 96 },
  { name: 'BBC Technology',      url: 'https://feeds.bbci.co.uk/news/technology/rss.xml', cat: 'tehnologie', w: 2.6 },
  { name: 'Ars Technica',        url: 'https://feeds.arstechnica.com/arstechnica/index', cat: 'tehnologie', w: 2.4 },
  { name: 'The Verge',           url: 'https://www.theverge.com/rss/index.xml', cat: 'tehnologie', w: 2.3 },
  { name: 'TechCrunch',          url: 'https://techcrunch.com/feed/', cat: 'tehnologie', w: 2 },

  // ── Spațiu ───────────────────────────────────────────────────────────────
  { name: 'NASA',                url: 'https://www.nasa.gov/news-release/feed/', cat: 'spatiu', w: 2.8, maxAge: 120 },
  { name: 'ESA',                 url: 'https://www.esa.int/rssfeed/Our_Activities/Space_Science', cat: 'spatiu', w: 2.6, maxAge: 168 },
  { name: 'Spaceflight Now',     url: 'https://spaceflightnow.com/feed/', cat: 'spatiu', w: 2.2, maxAge: 96 },
  { name: 'Space.com',           url: 'https://www.space.com/feeds/all', cat: 'spatiu', w: 2.1 },
  { name: 'Universe Today',      url: 'https://www.universetoday.com/feed/', cat: 'spatiu', w: 1.9, maxAge: 96 },

  // ── Exemple de surse românești (scoate // ca să le activezi) ──────────────
  // { name: 'Digi24',  url: 'https://www.digi24.ro/rss', cat: 'auto', w: 2, lang: 'ro' },
  // { name: 'HotNews', url: 'https://hotnews.ro/feed', cat: 'auto', w: 2, lang: 'ro' },
];

// Câte știri păstrăm în fiecare categorie și în „Cele mai importante"
export const PER_CATEGORY = 16;
export const TOP_COUNT = 7;
