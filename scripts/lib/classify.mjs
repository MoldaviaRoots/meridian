// Clasificare pe categorii după cuvinte cheie (engleză + română).
// Fiecare cuvânt are o greutate; titlul contează dublu față de rezumat.

const K = {
  razboi: {
    3: ['war', 'wars', 'warfare', 'missile', 'missiles', 'airstrike', 'airstrikes', 'air strike', 'air strikes',
        'troops', 'ceasefire', 'cease-fire', 'truce', 'invasion', 'shelling', 'frontline', 'front line',
        'drone attack', 'drone strike', 'drone strikes', 'artillery', 'offensive', 'counteroffensive',
        'battlefield', 'warship', 'warplanes', 'fighter jets', 'hostages', 'insurgents', 'militants',
        'război', 'rachete', 'trupe', 'armistițiu', 'bombardament', 'bombardamente', 'frontului'],
    2: ['military', 'army', 'navy', 'soldiers', 'killed in', 'strikes on', 'attack on', 'bombing', 'bomb',
        'weapons', 'arms deal', 'nato', 'pentagon', 'defence', 'defense', 'hamas', 'hezbollah', 'houthi',
        'houthis', 'idf', 'blockade', 'nuclear weapons', 'casualties', 'drones', 'sea drone', 'conflict',
        'armata', 'armată', 'militar', 'militari', 'drone', 'atac', 'atacuri', 'apărare'],
    1: ['attack', 'attacks', 'gaza', 'west bank', 'ukraine', 'ukrainian', 'kyiv', 'kremlin', 'sudan', 'security',
        'ucraina', 'gaza', 'securitate'],
  },
  politica: {
    3: ['election', 'elections', 'electoral', 'parliament', 'prime minister', 'president-elect', 'coalition',
        'referendum', 'impeachment', 'senate', 'congress', 'lawmakers', 'cabinet', 'alegeri', 'parlament',
        'premier', 'prim-ministru', 'coaliție', 'guvern', 'președinte', 'senat'],
    2: ['government', 'minister', 'president', 'opposition', 'vote', 'voters', 'party', 'campaign', 'summit',
        'diplomat', 'diplomacy', 'diplomatic', 'talks', 'sanctions', 'european commission', 'white house',
        'downing street', 'eu leaders', 'supreme court', 'constitution', 'legislation', 'protest',
        'protesters', 'treaty', 'MP', 'MPs', 'chancellor', 'ministru', 'vot', 'partid', 'sancțiuni', 'tratat'],
    1: ['trump', 'putin', 'xi jinping', 'macron', 'starmer', 'merz', 'EU', 'policy', 'court', 'brussels',
        'uniunea europeană', 'UE'],
  },
  financiar: {
    3: ['stocks', 'stock market', 'wall street', 'nasdaq', 's&p 500', 'dow jones', 'ftse', 'inflation',
        'interest rate', 'interest rates', 'central bank', 'federal reserve', 'the fed', 'ecb', 'gdp',
        'recession', 'tariff', 'tariffs', 'oil prices', 'bitcoin', 'crypto', 'earnings', 'bond yields',
        'bursa', 'bursă', 'acțiuni', 'inflație', 'dobândă', 'dobânzi', 'pib', 'recesiune', 'tarife'],
    2: ['economy', 'economic', 'markets', 'market', 'investors', 'shares', 'banks', 'banking', 'bank failure', 'bank of', 'trade',
        'oil price', 'crude', 'gold price', 'currency', 'dollar', 'euro', 'profit', 'revenue', 'imf',
        'debt', 'jobs report', 'unemployment', 'merger', 'acquisition', 'ipo', 'billion', 'retail sales',
        'economie', 'economic', 'piețe', 'investitori', 'bancă', 'bănci', 'curs', 'leu', 'datorie'],
    1: ['company', 'companies', 'deal', 'price', 'prices', 'business', 'firm', 'companie', 'prețuri'],
  },
  stiinta: {
    3: ['scientists', 'physicists', 'researchers discovered', 'physics', 'quantum', 'chemistry', 'genome',
        'evolution', 'fossil', 'fossils', 'dinosaur', 'species', 'neuroscience', 'oamenii de știință',
        'cercetătorii', 'fizică', 'cuantic', 'specie', 'fosilă', 'dinozaur'],
    2: ['study', 'researchers', 'research', 'discovery', 'experiment', 'laboratory', 'dna', 'biology',
        'mathematics', 'particle', 'molecule', 'cells', 'brain', 'studiu', 'cercetare', 'descoperire'],
    1: ['science', 'scientific', 'journal', 'știință', 'științific'],
  },
  sanatate: {
    3: ['health', 'hospital', 'hospitals', 'patients', 'disease', 'outbreak', 'vaccine', 'vaccines',
        'cancer', 'pandemic', 'virus', 'dementia', 'alzheimer', "alzheimer's", 'diabetes', 'obesity',
        'clinical trial', 'NHS', 'WHO', 'world health organization', 'measles', 'ebola', 'hiv', 'aids', 'malaria', 'dengue',
        'sănătate', 'spital', 'pacienți', 'boală', 'vaccin', 'cancer', 'virus', 'epidemie'],
    2: ['drug', 'drugs', 'medicine', 'medical', 'doctors', 'nurses', 'infection', 'mental health', 'treatment',
        'therapy', 'heart', 'flu', 'covid', 'surgery', 'diet', 'nutrition', 'medicament', 'medici',
        'tratament', 'inimă', 'gripă'],
    1: ['study finds', 'risk', 'symptoms', 'risc', 'simptome'],
  },
  geografie: {
    3: ['earthquake', 'quake', 'tsunami', 'volcano', 'eruption', 'hurricane', 'typhoon', 'cyclone', 'flood',
        'floods', 'flooding', 'drought', 'wildfire', 'wildfires', 'heatwave', 'heat wave', 'glacier', 'glaciers',
        'landslide', 'climate change', 'el niño', 'la niña', 'cutremur', 'vulcan', 'erupție', 'inundații',
        'secetă', 'incendiu de vegetație', 'ghețar', 'uragan', 'taifun'],
    2: ['climate', 'storm', 'storms', 'sea level', 'ocean', 'oceans', 'river', 'rivers', 'deforestation',
        'biodiversity', 'emissions', 'carbon', 'weather', 'arctic', 'antarctic', 'antarctica', 'rainforest',
        'desert', 'mountain', 'cop31', 'climă', 'furtună', 'ocean', 'râu', 'emisii', 'vreme', 'arctica'],
    1: ['environment', 'environmental', 'nature', 'mediu', 'natură'],
  },
  istorie: {
    3: ['archaeologists', 'archaeology', 'archaeological', 'excavation', 'excavations', 'ancient', 'tomb',
        'ruins', 'medieval', 'shipwreck', 'neolithic', 'bronze age', 'iron age', 'prehistoric', 'roman empire',
        'pharaoh', 'viking', 'vikings', 'artefact', 'artefacts', 'artifact', 'artifacts', 'papyrus',
        'arheologi', 'arheologic', 'arheologie', 'antic', 'antică', 'mormânt', 'ruine', 'medieval', 'epava',
        'epavă', 'neolitic'],
    2: ['history', 'historian', 'historians', 'heritage', 'century-old', 'manuscript', 'anniversary',
        'world war ii', 'wwii', 'world war i', 'holocaust', 'empire', 'dynasty', 'monument', 'istorie',
        'istoric', 'patrimoniu', 'manuscris', 'imperiu'],
    1: ['museum', 'muzeu', 'century', 'secol'],
  },
  tehnologie: {
    3: ['artificial intelligence', 'ai model', 'ai models', 'openai', 'chatgpt', 'chatbot', 'nvidia',
        'semiconductor', 'semiconductors', 'chip', 'chips', 'cyberattack', 'cyber attack', 'hackers', 'data breach',
        'robot', 'robots', 'robotics', 'smartphone', 'iphone', 'quantum computer', 'anthropic', 'llm',
        'inteligență artificială', 'inteligența artificială', 'cip', 'cipuri', 'hackeri', 'atac cibernetic'],
    2: ['AI', 'tech', 'technology', 'software', 'google', 'apple', 'microsoft', 'meta', 'amazon', 'tesla',
        'startup', 'app', 'apps', 'internet', 'starlink', 'electric vehicle', 'evs', 'cyber', 'algorithm',
        'data center', 'data centers', 'tehnologie', 'aplicație', 'centre de date'],
    1: ['digital', 'online', 'platform', 'platformă'],
  },
  spatiu: {
    3: ['nasa', 'esa', 'spacex', 'rocket', 'astronaut', 'astronauts', 'spacecraft', 'telescope', 'asteroid',
        'comet', 'galaxy', 'galaxies', 'exoplanet', 'black hole', 'space station', 'artemis', 'lunar',
        'mars', 'jupiter', 'saturn', 'orbit', 'satellite launch', 'ISS', 'rachetă', 'astronaut', 'telescop',
        'asteroid', 'cometă', 'galaxie', 'stația spațială', 'lunar', 'marte'],
    2: ['space', 'satellite', 'satellites', 'moon', 'launch', 'launches', 'solar', 'cosmic', 'planet',
        'hubble', 'webb', 'universe', 'spațiu', 'satelit', 'sateliți', 'lună', 'lansare', 'planetă', 'univers'],
    1: ['star', 'stars', 'sun', 'stea', 'soare'],
  },
};

// Precompilăm expresiile
const RULES = Object.entries(K).map(([cat, tiers]) => ({
  cat,
  words: Object.entries(tiers).flatMap(([w, list]) =>
    list.map(word => {
      const cs = word !== word.toLowerCase();            // cuvintele cu majuscule (AI, WHO, EU) sunt sensibile la majuscule
      return { w: Number(w), cs, re: new RegExp(`(^|[^\\p{L}\\p{N}])${escape(cs ? word : word.toLowerCase())}(?=$|[^\\p{L}\\p{N}])`, cs ? 'u' : 'iu') };
    })
  ),
}));

function escape(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, m => '\\' + m); }

export function scoreCategories(title, summary) {
  const T = title || '', S = summary || '';
  const t = T.toLowerCase(), s = S.toLowerCase();
  const out = {};
  for (const r of RULES) {
    let sc = 0;
    for (const { w, cs, re } of r.words) {
      if (re.test(cs ? T : t)) sc += w * 2;
      else if (re.test(cs ? S : s)) sc += w;
    }
    out[r.cat] = sc;
  }
  return out;
}

// feedCat: categoria declarată a fluxului sau "auto"
export function classify(item, feedCat) {
  const sc = scoreCategories(item.title, item.summary);
  const ranked = Object.entries(sc).sort((a, b) => b[1] - a[1]);
  const [bestCat, best] = ranked[0];
  if (feedCat === 'auto') {
    if (best < 3) return null;                 // prea vag pentru a fi încadrat
    return { cat: bestCat, strength: best };
  }
  const own = sc[feedCat] || 0;
  // O știre dintr-un flux de știință despre o rachetă ajunge la Spațiu etc.
  if (bestCat !== feedCat && best >= 6 && best >= own + 4) return { cat: bestCat, strength: best };
  return { cat: feedCat, strength: Math.max(own, 2) };
}
