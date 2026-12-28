/**
 * Cloudflare Worker for MaFolio — Literary, Language & Culture Hub
 * Endpoints:
 *   GET  /api/data       -> Fetch siteData JSON from Cloudflare D1 (id = 'main')
 *   POST /api/login      -> Authenticate role-based editors & issue signed HMAC token
 *   POST /api/save       -> Verify auth & enforce server-side role scoping before saving to D1
 *   GET  /api/poems      -> Fetch poems from D1 poems table
 *   POST /api/poems      -> Submit a new poem (allowed for all 4 roles & visitors)
 *   PUT/PATCH /api/poems/:id -> Edit an existing poem (allowed for admin, user1, sreegovind, gayathri)
 *   POST /api/mafolio-app -> Mini Language Apps endpoint (uses env.GROQ_API_KEY if set, else mock response)
 */

const ROLE_CREDENTIALS = {
  admin: 'Admin@1972',
  user1: 'user1234',
  sreegovind: 'johnyhotboy',
  gayathri: 'pyruvate1234'
};

const VALID_LANGS = ['ml', 'hi', 'de', 'en', 'fr'];
const EDITOR_ROLES = ['admin', 'user1', 'sreegovind', 'gayathri'];
const VALID_APP_TYPES = ['jargon', 'poem', 'roots'];
const TOKEN_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Access-Control-Max-Age': '86400'
};

let schemaInitialized = false;

function jsonResponse(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store, no-cache, must-revalidate',
      Pragma: 'no-cache',
      ...CORS_HEADERS
    }
  });
}

async function ensureSchema(db) {
  if (schemaInitialized) return;
  await db.prepare(
    `CREATE TABLE IF NOT EXISTS site_data (
      id TEXT PRIMARY KEY,
      data_json TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      updated_by TEXT
    )`
  ).run();
  await db.prepare(
    `CREATE TABLE IF NOT EXISTS poems (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      author TEXT NOT NULL,
      language TEXT NOT NULL,
      body TEXT NOT NULL,
      featured INTEGER NOT NULL DEFAULT 0,
      approved INTEGER NOT NULL DEFAULT 1,
      created_by TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`
  ).run();
  schemaInitialized = true;
}

function toBase64Url(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(str) {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function getHmacKey(secret) {
  const enc = new TextEncoder();
  return crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

async function signToken(payloadObj, secret) {
  const enc = new TextEncoder();
  const payloadBytes = enc.encode(JSON.stringify(payloadObj));
  const payloadB64 = toBase64Url(payloadBytes);
  const key = await getHmacKey(secret);
  const sigBuffer = await crypto.subtle.sign('HMAC', key, enc.encode(payloadB64));
  const sigB64 = toBase64Url(new Uint8Array(sigBuffer));
  return `${payloadB64}.${sigB64}`;
}

async function verifyToken(token, secret) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [payloadB64, sigB64] = parts;
  try {
    const enc = new TextEncoder();
    const key = await getHmacKey(secret);
    const sigBytes = fromBase64Url(sigB64);
    const valid = await crypto.subtle.verify('HMAC', key, sigBytes, enc.encode(payloadB64));
    if (!valid) return null;

    const payloadJson = new TextDecoder().decode(fromBase64Url(payloadB64));
    const parsed = JSON.parse(payloadJson);
    if (!parsed || !parsed.role || !parsed.exp || Date.now() > parsed.exp) return null;
    if (!Object.prototype.hasOwnProperty.call(ROLE_CREDENTIALS, parsed.role)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function authenticateCredentials(username, password) {
  if (typeof username !== 'string' || typeof password !== 'string') return null;
  const cleanUser = username.trim();
  if (
    Object.prototype.hasOwnProperty.call(ROLE_CREDENTIALS, cleanUser) &&
    ROLE_CREDENTIALS[cleanUser] === password
  ) {
    return cleanUser;
  }
  return null;
}

async function resolveAuthRole(request, body, secret) {
  const authHeader = request.headers.get('Authorization') || '';
  if (authHeader.startsWith('Bearer ')) {
    const tokenPayload = await verifyToken(authHeader.slice(7).trim(), secret);
    if (tokenPayload) return { role: tokenPayload.role, invalidToken: false };
    return { role: null, invalidToken: true };
  }
  if (body && body.username && body.password) {
    const role = authenticateCredentials(body.username, body.password);
    return { role, invalidToken: !role };
  }
  return { role: null, invalidToken: false };
}

function normalizePoemRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    title: row.title,
    author: row.author,
    language: row.language,
    body: row.body,
    featured: Boolean(row.featured),
    approved: row.approved !== 0,
    created_by: row.created_by || 'visitor',
    created_at: row.created_at,
    updated_at: row.updated_at,
    isUser: true
  };
}

async function listPoems(db) {
  const result = await db
    .prepare(
      `SELECT id, title, author, language, body, featured, approved, created_by, created_at, updated_at
       FROM poems
       ORDER BY featured DESC, created_at DESC`
    )
    .all();
  return (result.results || []).map(normalizePoemRow);
}

function mergePoemsPreservingExisting(existingList = [], incomingList = [], isUserFlag = true) {
  const existingById = new Map((existingList || []).map((p) => [p.id, p]));
  const mergedMap = new Map();

  (incomingList || []).forEach((inc) => {
    if (!inc || !inc.id) return;
    const prev = existingById.get(inc.id);
    mergedMap.set(inc.id, {
      ...inc,
      ...(isUserFlag ? { isUser: true } : {}),
      featured: prev ? Boolean(prev.featured) : false,
      approved: prev ? prev.approved !== false : true
    });
  });

  (existingList || []).forEach((prev) => {
    if (prev && prev.id && !mergedMap.has(prev.id)) {
      mergedMap.set(prev.id, prev);
    }
  });

  return Array.from(mergedMap.values());
}

function applyScopedMerge(role, existingData, incomingData) {
  if (role === 'admin') {
    return incomingData;
  }

  // If DB is empty on first save, bootstrap base structure from incomingData
  const base = existingData && existingData.locales ? existingData : JSON.parse(JSON.stringify(incomingData));

  // Restricted editors cannot alter admin-only logo settings
  if (existingData && Object.prototype.hasOwnProperty.call(existingData, 'logo')) {
    base.logo = existingData.logo;
  } else if (role !== 'admin') {
    delete base.logo;
  }

  // Restricted editors can submit/edit userPoems but cannot delete existing ones
  if (Array.isArray(incomingData.userPoems)) {
    base.userPoems = mergePoemsPreservingExisting(base.userPoems, incomingData.userPoems, true);
  }

  if (role === 'user1') {
    // user1 can ONLY update Section 03 (books + books.kicker / books.title) and poems; Section 02 is restricted
    VALID_LANGS.forEach((lang) => {
      const incLocale = incomingData.locales && incomingData.locales[lang];
      const baseLocale = base.locales && base.locales[lang];
      if (!incLocale || !baseLocale) return;

      if (Array.isArray(incLocale.books)) {
        baseLocale.books = incLocale.books;
      }
      if (incLocale.ui && baseLocale.ui) {
        if (typeof incLocale.ui['books.kicker'] === 'string') {
          baseLocale.ui['books.kicker'] = incLocale.ui['books.kicker'];
        }
        if (typeof incLocale.ui['books.title'] === 'string') {
          baseLocale.ui['books.title'] = incLocale.ui['books.title'];
        }
      }
    });
    return base;
  }

  if (role === 'sreegovind') {
    // sreegovind can ONLY update Hindi ('hi') content and poems (cannot delete existing starterPoems)
    if (incomingData.locales && incomingData.locales.hi) {
      const prevStarter = (base.locales.hi && base.locales.hi.starterPoems) || [];
      const prevPlates = (base.locales.hi && base.locales.hi.plates) || [];
      base.locales.hi = {
        ...incomingData.locales.hi,
        plates: Array.isArray(incomingData.locales.hi.plates) ? incomingData.locales.hi.plates : prevPlates,
        starterPoems: mergePoemsPreservingExisting(
          prevStarter,
          incomingData.locales.hi.starterPoems,
          false
        )
      };
    }
    return base;
  }

  if (role === 'gayathri') {
    // gayathri can ONLY update English ('en') content and poems (cannot delete existing starterPoems)
    if (incomingData.locales && incomingData.locales.en) {
      const prevStarter = (base.locales.en && base.locales.en.starterPoems) || [];
      const prevPlates = (base.locales.en && base.locales.en.plates) || [];
      base.locales.en = {
        ...incomingData.locales.en,
        plates: Array.isArray(incomingData.locales.en.plates) ? incomingData.locales.en.plates : prevPlates,
        starterPoems: mergePoemsPreservingExisting(
          prevStarter,
          incomingData.locales.en.starterPoems,
          false
        )
      };
    }
    return base;
  }

  return null;
}

const LANG_NAMES = {
  ml: 'Malayalam',
  en: 'English',
  hi: 'Hindi',
  de: 'German',
  fr: 'French'
};

function buildMafolioAppStubResult(appType, rawText, lang = 'ml') {
  const text = String(rawText || '').trim();
  const activeLang = VALID_LANGS.includes(lang) ? lang : 'ml';
  const labels = {
    ml: {
      jargon: 'ലളിതവും സൗഹൃദപരവുമായ രൂപം:',
      jargonTail: '• പ്രധാന കാര്യം: കടുപ്പമുള്ള വാക്കുകൾ ലളിതമായ ഭാഷയിലേക്ക് മാറ്റി.',
      poem: 'സൗമ്യമായ കവിതാ പരിശോധന:',
      poemCap: '• വ്യാകരണ കുറിപ്പ്: വരിയുടെ തുടക്കത്തിലെ ചെറിയ അക്ഷരം വലിയ അക്ഷരമാക്കാം.',
      poemSpell: '• അക്ഷരശുദ്ധി: ചെറിയൊരു ടൈപ്പിംഗ് പിശക് ശ്രദ്ധയിൽപ്പെട്ടു.',
      poemClean: '• വ്യാകരണവും അക്ഷരശുദ്ധിയും: വരികൾ വളരെ വൃത്തിയുള്ളതാണ്.',
      poemFlow: (n) => `• താളവും ഒഴുക്കും: ${n} വരികളിൽ സ്വാഭാവികമായ ഒഴുക്കുണ്ട്.`,
      poemVoice: '• കവിയുടെ ശൈലി: നിങ്ങളുടെ ശൈലിയും ഭാവനയും അതേപടി കാത്തുസൂക്ഷിച്ചിരിക്കുന്നു.',
      roots: (w) => `പദവേരുകൾ: ${w}`,
      apple: 'ഉത്ഭവം: പഴയ ഇംഗ്ലീഷ് "æppel" (പ്രോട്ടോ-ജർമ്മാനിക് *aplaz) എന്നതിൽ നിന്ന് "ആപ്പിൾ" വന്നു; പണ്ട് ഏതൊരു മരപ്പഴത്തെയും സൂചിപ്പിക്കാനും ഇത് ഉപയോഗിച്ചിരുന്നു.',
      coir: 'ഉത്ഭവം: മലയാളം "കയർ" (kayar) എന്ന പദത്തിൽ നിന്നാണ് ഇംഗ്ലീഷിൽ "Coir" ഉണ്ടായത്.',
      chakka: 'ഉത്ഭവം: മലയാളം "ചക്ക" (chakka) പോർച്ചുഗീസ് "jaca" വഴി ഇംഗ്ലീഷിൽ "Jackfruit" ആയി.',
      jugad: 'ഉത്ഭവം: ഹിന്ദി/ഉർദു "जुगाड़" — ലളിതമായ വഴികളിലൂടെയുള്ള ബുദ്ധിപരമായ പരിഹാരം.',
      saudade: 'ഉത്ഭവം: ലാറ്റിൻ "solitas" എന്നതിൽ നിന്ന് പോർച്ചുഗീസ് "Saudade" ഉണ്ടായി.',
      fernweh: 'ഉത്ഭവം: ജർമ്മൻ "fern" (ദൂരം) + "weh" (വേദന) — യാത്രാകൊതി.',
      flaneur: 'ഉത്ഭവം: ഫ്രഞ്ച് "flâner" — നഗരക്കാഴ്ചകൾ സാവധാനം ആസ്വദിക്കുന്ന സഞ്ചാരി.',
      rootsHint: 'കൂടുതൽ വിവരങ്ങൾക്ക് env.GROQ_API_KEY ബന്ധിപ്പിക്കാവുന്നതാണ്.',
      rules: [
        ['പ്രസ്തുത വിഷയവുമായി ബന്ധപ്പെട്ട്,', 'ഈ വിഷയത്തിൽ,'],
        ['താങ്കളുടെ അപേക്ഷ പരിശോധിച്ചതിനുശേഷം മാത്രമേ തുടർനടപടികൾ സ്വീകരിക്കുവാൻ സാധിക്കുകയുള്ളൂ എന്ന് ഇതിനാൽ അറിയിച്ചുകൊള്ളുന്നു.', 'നിങ്ങളുടെ അപേക്ഷ പരിശോധിച്ച ശേഷമേ അടുത്ത പടി എടുക്കാൻ കഴിയൂ.'],
        ['മേൽപ്പറഞ്ഞ കാരണങ്ങളാൽ,', 'ഇതിനാൽ,'],
        ['പ്രസ്തുത രേഖകൾ നിശ്ചിത സമയപരിധിക്കുള്ളിൽ സമർപ്പിക്കുവാൻ കഴിയാത്തപക്ഷം പ്രവേശനം താൽക്കാലികമായി നിർത്തിവയ്ക്കുന്നതായിരിക്കും.', 'ആവശ്യമായ രേഖകൾ സമയത്ത് നൽകിയില്ലെങ്കിൽ പ്രവേശനം താൽക്കാലികമായി നിർത്തിവച്ചേക്കാം.']
      ]
    },
    en: {
      jargon: 'Friendly Plain English:',
      jargonTail: '• Clearer wording: Stiff phrases were swapped for natural everyday English.',
      poem: 'Gentle Poem Review:',
      poemCap: '• Grammar note: Capitalize lowercase line starts ("i" / "ich" / "j’ai") unless intentional.',
      poemSpell: '• Spelling note: Spotted a small typo (such as "recieve" or "untill") worth fixing.',
      poemClean: '• Grammar & spelling: Clean and readable with no distracting typos.',
      poemFlow: (n) => `• Flow & pacing: ${n} ${n === 1 ? 'line' : 'lines'} with natural breathing room at line breaks.`,
      poemVoice: '• Voice preserved: Keeps your phrasing and imagery completely yours.',
      roots: (w) => `Word Roots: ${w}`,
      apple: 'Origin: From Old English "æppel" (Proto-Germanic *aplaz), adopted into Malayalam as "ആപ്പിൾ" — once a general word for any tree fruit.',
      coir: 'Origin: From Malayalam "kayar" (കയർ), meaning twisted cord or rope spun from coconut husk.',
      chakka: 'Origin: From Malayalam "chakka" (ചക്ക) -> Portuguese "jaca" -> English "jackfruit."',
      jugad: 'Origin: From Hindi/Urdu "जुगाड़" — resourceful, everyday creative problem-solving.',
      saudade: 'Origin: From Latin "solitas" (solitude), becoming Portuguese "saudade" for bittersweet longing.',
      fernweh: 'Origin: German "fern" (far) + "weh" (ache) — a longing to see faraway places.',
      flaneur: 'Origin: French "flâner" — a leisurely observer wandering city streets.',
      rootsHint: 'Plug in env.GROQ_API_KEY in worker/worker.js for live multi-language dictionary lookups.',
      rules: [
        ['pursuant to', 'following'],
        ['please be advised that', 'just so you know,'],
        ['we are unable to', 'we cannot'],
        ['expedite', 'speed up'],
        ['reimbursement request', 'refund request'],
        ['prior to', 'before'],
        ['conclusion of', 'end of'],
        ['quarterly fiscal audit', 'end-of-quarter check'],
        ['failure to remit', 'if you do not send'],
        ['requisite documentation', 'needed forms'],
        ['within the stipulated timeframe', 'on time'],
        ['may result in', 'could lead to'],
        ['temporary suspension of portal privileges', 'a short pause on your account access'],
        ['utilize', 'use']
      ]
    },
    hi: {
      jargon: 'सरल और सहज रूप:',
      jargonTail: '• मुख्य बात: कठिन वाक्यांशों को सरल बोलचाल की भाषा में बदला गया।',
      poem: 'कविता की कोमल समीक्षा:',
      poemCap: '• व्याकरण संकेत: पंक्ति की शुरुआत का छोटा अक्षर बड़ा किया जा सकता है।',
      poemSpell: '• वर्तनी संकेत: एक छोटी वर्तनी चूक दिखी जिसे सुधारा जा सकता है।',
      poemClean: '• व्याकरण और वर्तनी: रचना साफ-सुथरी और स्वाभाविक है।',
      poemFlow: (n) => `• लय और प्रवाह: ${n} पंक्तियाँ पढ़ने में शांत और सहज गति बनाती हैं।`,
      poemVoice: '• आपकी आवाज़ सुरक्षित: आपके बिंब और कहने का अंदाज़ पूरी तरह सुरक्षित हैं।',
      roots: (w) => `शब्द मूल: ${w}`,
      apple: 'मूल: पुरानी अंग्रेज़ी "æppel" (प्रोटो-जर्मनिक *aplaz) से अंग्रेज़ी "Apple" और मलयालम "ആപ്പിൾ" आया।',
      coir: 'मूल: मलयालम शब्द "कयर" (കയർ) से अंग्रेज़ी "Coir" बना है।',
      chakka: 'मूल: मलयालम "ചക്ക" से पुर्तगाली "jaca" होते हुए अंग्रेज़ी "Jackfruit" बना।',
      jugad: 'मूल: हिन्दी/उर्दू "जुगाड़" — कम साधनों में सूझबूझ से सरल उपाय निकालना।',
      saudade: 'मूल: लैटिन "solitas" से पुर्तगाली शब्द "Saudade" बना।',
      fernweh: 'मूल: जर्मन "fern" (दूर) + "weh" (पीड़ा) — दूर घूमने की चाह।',
      flaneur: 'मूल: फ़्रेंच "flâner" — बिना जल्दी के शहर निहारने वाला यात्री।',
      rootsHint: 'लाइव शब्दकोश के लिए worker/worker.js में env.GROQ_API_KEY जोड़ें।',
      rules: [
        ['उपर्युक्त संदर्भ में आपको सूचित किया जाता है कि', 'इस विषय में,'],
        ['निर्धारित समय-सीमा के भीतर अपेक्षित दस्तावेज़ प्रस्तुत न करने पर आवेदन निरस्त किया जा सकता है।', 'समय पर ज़रूरी कागज़ात न देने पर आपका आवेदन रद्द हो सकता है।'],
        ['संबंधित अधिकारी की पूर्वानुमति के पश्चात् ही प्रतिपूर्ति अनुरोध पर अग्रिम कार्यवाही संभव हो सकेगी।', 'अधिकारी की मंज़ूरी के बाद ही रिफंड पर अगली कार्रवाई हो पाएगी।']
      ]
    },
    de: {
      jargon: 'Herzliches Alltagsdeutsch:',
      jargonTail: '• Klarere Worte: Steife Wendungen wurden in freundliches Alltagsdeutsch übertragen.',
      poem: 'Sanfte Gedicht-Rückmeldung:',
      poemCap: '• Grammatikhinweis: Eine kleingeschriebene Zeile (z. B. „ich“) kann großgeschrieben werden, sofern kein Stilmittel.',
      poemSpell: '• Rechtschreibhinweis: Ein kleiner Tippfehler lässt sich leicht korrigieren.',
      poemClean: '• Grammatik & Rechtschreibung: Sauber und stimmig—keine störenden Fehler gefunden.',
      poemFlow: (n) => `• Rhythmus & Fluss: ${n} ${n === 1 ? 'Zeile' : 'Zeilen'} mit ruhigem Lesetempo.`,
      poemVoice: '• Stimme bewahrt: Ihre Bilder und Sprache bleiben vollständig erhalten.',
      roots: (w) => `Wortwurzeln: ${w}`,
      apple: 'Herkunft: Vom urgermanischen *aplaz (Altenglisch „æppel“), über das Englische als „ആപ്പിൾ“ ins Malayalam gelangt.',
      coir: 'Herkunft: Vom Malayalam-Wort „kayar“ (കയർ) — gedrehte Schnur aus Kokosfasern.',
      chakka: 'Herkunft: Von Malayalam „chakka“ (ചക്ക) über Portugiesisch „jaca“ zu „Jackfruit“.',
      jugad: 'Herkunft: Aus Hindi/Urdu „जुगाड़“ — erfinderische Lösung mit einfachen Mitteln.',
      saudade: 'Herkunft: Vom Lateinischen „solitas“ (Einsamkeit) zum portugiesischen „Saudade“.',
      fernweh: 'Herkunft: Deutsch aus „fern“ + „weh“ — die Sehnsucht nach fernen Orten.',
      flaneur: 'Herkunft: Französisch „flâner“ — gemächlicher Stadtspaziergänger.',
      rootsHint: 'Für Live-Etymologie env.GROQ_API_KEY in worker/worker.js aktivieren.',
      rules: [
        ['Gemäß unserer vorherigen Mitteilung möchten wir Sie darüber in Kenntnis setzen, dass', 'Wie schon besprochen:'],
        ['eine Bearbeitung Ihres Antrags erst nach Abschluss der Prüfung erfolgen kann.', 'Wir können Ihren Antrag erst bearbeiten, wenn die Prüfung fertig ist.'],
        ['Bei Nichteinreichung der erforderlichen Unterlagen innerhalb der festgelegten Frist behalten wir uns eine vorübergehende Sperrung vor.', 'Wenn die nötigen Unterlagen nicht pünktlich eingehen, pausieren wir den Zugang kurzzeitig.']
      ]
    },
    fr: {
      jargon: 'Version simple et chaleureuse :',
      jargonTail: '• Mots plus clairs : Les formules figées ont été allégées.',
      poem: 'Relecture douce du poème :',
      poemCap: '• Grammaire : Une minuscule en début de vers (« j’ai » / « i ») peut prendre une majuscule sauf choix stylistique.',
      poemSpell: '• Orthographe : Petite coquille repérée, facile à corriger.',
      poemClean: '• Grammaire & orthographe : Texte propre et fluide, sans faute gênante.',
      poemFlow: (n) => `• Rythme : ${n} vers offrant une cadence posée.`,
      poemVoice: '• Voix préservée : Vos images et votre style restent entièrement les vôtres.',
      roots: (w) => `Racines du mot : ${w}`,
      apple: 'Origine : Du vieil anglais « æppel » (proto-germanique *aplaz), passé ensuite au malayalam sous la forme « ആപ്പിൾ ».',
      coir: 'Origine : Du malayalam « kayar » (കയർ), corde en fibres de noix de coco.',
      chakka: 'Origine : Du malayalam « chakka » (ചക്ക) -> portugais « jaca » -> « jacquier / jackfruit ».',
      jugad: 'Origine : Du hindi/ourdou « जुगाड़ » — solution astucieuse avec peu de moyens.',
      saudade: 'Origine : Du latin « solitas » (solitude) vers le portugais « Saudade ».',
      fernweh: 'Origine : De l’allemand « fern » (loin) + « weh » (douleur) — envie de grands voyages.',
      flaneur: 'Origine : Du français « flâner » — promeneur curieux qui observe la ville.',
      rootsHint: 'Ajoutez env.GROQ_API_KEY dans worker/worker.js pour les recherches en direct.',
      rules: [
        ['Suite à notre précédent échange, nous vous informons qu’il ne nous est pas possible d’accélérer votre demande avant la clôture de l’audit trimestriel.', 'Comme convenu, nous ne pouvons pas traiter votre demande plus vite avant la fin de la vérification trimestrielle.'],
        ['À défaut de transmission des pièces justificatives requises dans les délais impartis, l’accès au portail pourra être suspendu.', 'Si vous n’envoyez pas les documents demandés à temps, votre accès au portail pourra être mis en pause.']
      ]
    }
  };
  const t = labels[activeLang] || labels.ml;

  if (appType === 'jargon') {
    let plain = text;
    (t.rules || []).forEach(([from, next]) => {
      const escaped = String(from).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const startB = /^[A-Za-z0-9]/.test(from) ? '\\b' : '';
      const endB = /[A-Za-z0-9]$/.test(from) ? '\\b' : '';
      plain = plain.replace(new RegExp(`${startB}${escaped}${endB}`, 'gi'), next);
    });
    plain = plain.replace(/\s+/g, ' ').trim();
    if (plain && /^[a-zà-ÿ]/.test(plain)) plain = plain.charAt(0).toUpperCase() + plain.slice(1);

    return `${t.jargon}\n${plain}\n\n${t.jargonTail}`;
  }

  if (appType === 'poem') {
    const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const notes = [];
    if (/(?:^|\s)i(?:\s|$)/m.test(text) || /^(?:ich|j['’]ai)\b/m.test(text)) {
      notes.push(t.poemCap);
    }
    if (/\b(teh|recieve|seperate|untill|occured)\b/i.test(text)) {
      notes.push(t.poemSpell);
    }
    if (!notes.length) {
      notes.push(t.poemClean);
    }
    notes.push(t.poemFlow(lines.length));
    notes.push(t.poemVoice);

    return [t.poem, ...notes].join('\n');
  }

  const normalized = text.toLowerCase();
  if (normalized.includes('ആപ്പിൾ') || normalized === 'apple') {
    return `${t.roots(text)}\n${t.apple}`;
  }
  if (normalized.includes('കയർ') || normalized.includes('कयर') || normalized.startsWith('coir')) {
    return `${t.roots(text)}\n${t.coir}`;
  }
  if (normalized.includes('ചക്ക') || normalized === 'chakka') {
    return `${t.roots(text)}\n${t.chakka}`;
  }
  if (normalized.includes('जुगाड़') || normalized === 'jugaad' || normalized === 'jugad') {
    return `${t.roots(text)}\n${t.jugad}`;
  }
  if (normalized === 'saudade') {
    return `${t.roots('Saudade')}\n${t.saudade}`;
  }
  if (normalized === 'fernweh') {
    return `${t.roots('Fernweh')}\n${t.fernweh}`;
  }
  if (normalized === 'flâneur' || normalized === 'flaneur') {
    return `${t.roots(text)}\n${t.flaneur}`;
  }

  return `${t.roots(text)}\n• ${t.rootsHint}`;
}

async function callGroqMafolioApp(env, appType, text, lang) {
  const langName = LANG_NAMES[lang] || 'Malayalam';
  const taskInstructions = {
    jargon: `Rewrite stiff or complicated text into warm, friendly everyday ${langName}, followed by a concise 3-bullet summary in ${langName}.`,
    poem: `Gently review the writer's poem for spelling, grammar, and rhythm in ${langName}, keeping the writer's original poem lines and voice intact.`,
    roots: `Explain the origin and etymology of the given word in warm, everyday ${langName}, keeping the word itself intact and ending with one simple memory tip in ${langName}.`
  };

  const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${env.GROQ_API_KEY}`
    },
    body: JSON.stringify({
      model: env.GROQ_MODEL || 'llama-3.1-8b-instant',
      temperature: 0.4,
      max_tokens: 450,
      messages: [
        {
          role: 'system',
          content: `You are a helpful literary & language assistant for MaFolio. Always reply entirely in ${langName} (${lang}), in warm everyday language with zero jargon. ${taskInstructions[appType]}`
        },
        { role: 'user', content: text }
      ]
    })
  });

  if (!groqRes.ok) {
    const errText = await groqRes.text().catch(() => '');
    throw new Error(`Groq API error (${groqRes.status}): ${errText || groqRes.statusText}`);
  }

  const groqData = await groqRes.json();
  return (groqData && groqData.choices && groqData.choices[0] && groqData.choices[0].message && groqData.choices[0].message.content || '').trim();
}

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    try {
      const url = new URL(request.url);
      const pathname = url.pathname.replace(/\/+$/, '') || '/';
      const secret = env.AUTH_SECRET || 'folio-hub-hmac-secret-change-me';

      // Mini Language Apps endpoint: POST /api/mafolio-app
      if (pathname === '/api/mafolio-app' && request.method === 'POST') {
        const body = await request.json().catch(() => null);
        if (!body || typeof body !== 'object') {
          return jsonResponse({ ok: false, error: 'Please send valid JSON.' }, 400);
        }

        // Spam honeypot check
        if (String(body.honeypot || '').trim().length > 0) {
          return jsonResponse({ ok: false, error: 'Request blocked.' }, 400);
        }

        const appType = String(body.appType || '').trim();
        const text = String(body.text || '').trim();
        const lang = VALID_LANGS.includes(String(body.lang || '').trim())
          ? String(body.lang).trim()
          : 'ml';

        if (!VALID_APP_TYPES.includes(appType)) {
          return jsonResponse({ ok: false, error: 'Invalid appType. Use "jargon", "poem", or "roots".' }, 400);
        }
        if (!text) {
          return jsonResponse({ ok: false, error: 'Please enter some text first.' }, 400);
        }
        if (text.length > 4000) {
          return jsonResponse({ ok: false, error: 'Please keep your text under 4,000 characters.' }, 400);
        }

        // Groq AI integration (enabled automatically once `wrangler secret put GROQ_API_KEY` is configured)
        if (env && env.GROQ_API_KEY) {
          const aiText = await callGroqMafolioApp(env, appType, text, lang);
          if (aiText) {
            return jsonResponse({ ok: true, source: 'groq', lang, result: aiText });
          }
        }

        return jsonResponse({
          ok: true,
          source: 'mock',
          lang,
          result: buildMafolioAppStubResult(appType, text, lang)
        });
      }

      if (!env || !env.DB) {
        return jsonResponse({ ok: false, error: 'D1 database binding "DB" is not configured.' }, 500);
      }

      if (pathname.startsWith('/api/')) {
        await ensureSchema(env.DB);
      }

      // 1. GET /api/data
      if (pathname === '/api/data' && request.method === 'GET') {
        const row = await env.DB.prepare(
          'SELECT data_json, updated_at, updated_by FROM site_data WHERE id = ?'
        )
          .bind('main')
          .first();

        const dbPoems = await listPoems(env.DB);

        if (!row) {
          return jsonResponse({ ok: true, data: null, poems: dbPoems });
        }

        const parsedData = JSON.parse(row.data_json);
        return jsonResponse({
          ok: true,
          data: parsedData,
          poems: dbPoems,
          updated_at: row.updated_at,
          updated_by: row.updated_by
        });
      }

      // 2. POST /api/login
      if (pathname === '/api/login' && request.method === 'POST') {
        const body = await request.json().catch(() => null);
        const role = body ? authenticateCredentials(body.username, body.password) : null;

        if (!role) {
          return jsonResponse({ ok: false, error: 'Invalid credentials.' }, 401);
        }

        const token = await signToken(
          { user: role, role, exp: Date.now() + TOKEN_TTL_MS },
          secret
        );

        return jsonResponse({ ok: true, user: role, role, token });
      }

      // 3. GET /api/poems
      if (pathname === '/api/poems' && request.method === 'GET') {
        const poems = await listPoems(env.DB);
        return jsonResponse({ ok: true, poems });
      }

      // 4. POST /api/poems (Submit new poem — allowed for admin, user1, sreegovind, gayathri, and visitors)
      if (pathname === '/api/poems' && request.method === 'POST') {
        const body = await request.json().catch(() => null);
        if (!body || typeof body !== 'object') {
          return jsonResponse({ ok: false, error: 'Invalid JSON body.' }, 400);
        }

        const { role: authRole, invalidToken } = await resolveAuthRole(request, body, secret);
        if (invalidToken) {
          return jsonResponse({ ok: false, error: 'Session expired or invalid credentials. Please sign in again.' }, 401);
        }
        if (authRole && !EDITOR_ROLES.includes(authRole)) {
          return jsonResponse({ ok: false, error: 'You do not have permission to submit poems.' }, 403);
        }

        const title = String(body.title || '').trim();
        const author = String(body.author || '').trim();
        const language = String(body.language || '').trim();
        const poemBody = String(body.body ?? body.content ?? '').trim();

        if (title.length < 2 || author.length < 2 || language.length < 2 || poemBody.length < 10) {
          return jsonResponse({
            ok: false,
            error: 'Title, author, language, and poem body (at least 10 characters) are required.'
          }, 400);
        }

        const id = String(body.id || `user-${Date.now()}`).trim();
        const now = new Date().toISOString();
        const featured = authRole === 'admin' && body.featured ? 1 : 0;
        const approved = authRole === 'admin' && body.approved === false ? 0 : 1;
        const createdBy = authRole || 'visitor';

        await env.DB.prepare(
          `INSERT INTO poems (id, title, author, language, body, featured, approved, created_by, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
          .bind(id, title, author, language, poemBody, featured, approved, createdBy, now, now)
          .run();

        const newPoem = {
          id,
          title,
          author,
          language,
          body: poemBody,
          featured: Boolean(featured),
          approved: Boolean(approved),
          created_by: createdBy,
          created_at: now,
          updated_at: now,
          isUser: true
        };

        // Keep site_data.userPoems synced if site_data exists
        const existingRow = await env.DB.prepare('SELECT data_json FROM site_data WHERE id = ?').bind('main').first();
        if (existingRow) {
          const siteData = JSON.parse(existingRow.data_json);
          siteData.userPoems = [newPoem, ...(Array.isArray(siteData.userPoems) ? siteData.userPoems : [])];
          await env.DB.prepare(
            'UPDATE site_data SET data_json = ?, updated_at = ?, updated_by = ? WHERE id = ?'
          )
            .bind(JSON.stringify(siteData), now, createdBy, 'main')
            .run();
        }

        const poems = await listPoems(env.DB);
        return jsonResponse({ ok: true, poem: newPoem, poems }, 201);
      }

      // 5. PUT / PATCH /api/poems/:id (Edit existing poem — explicit permission for all 4 roles)
      if (pathname.startsWith('/api/poems/') && (request.method === 'PUT' || request.method === 'PATCH')) {
        const poemId = decodeURIComponent(pathname.slice('/api/poems/'.length)).trim();
        if (!poemId) {
          return jsonResponse({ ok: false, error: 'Missing poem ID.' }, 400);
        }

        const body = await request.json().catch(() => null);
        if (!body || typeof body !== 'object') {
          return jsonResponse({ ok: false, error: 'Invalid JSON body.' }, 400);
        }

        const { role: authRole } = await resolveAuthRole(request, body, secret);
        if (!authRole) {
          return jsonResponse({ ok: false, error: 'Authentication required to edit poems. Please sign in.' }, 401);
        }
        if (!EDITOR_ROLES.includes(authRole)) {
          return jsonResponse({ ok: false, error: 'You do not have permission to edit poems.' }, 403);
        }

        const title = String(body.title || '').trim();
        const author = String(body.author || '').trim();
        const language = String(body.language || '').trim();
        const poemBody = String(body.body ?? body.content ?? '').trim();

        if (title.length < 2 || author.length < 2 || language.length < 2 || poemBody.length < 10) {
          return jsonResponse({
            ok: false,
            error: 'Title, author, language, and poem body (at least 10 characters) are required.'
          }, 400);
        }

        const now = new Date().toISOString();
        const existingPoemRow = await env.DB.prepare(
          'SELECT id, featured, approved, created_by, created_at FROM poems WHERE id = ?'
        )
          .bind(poemId)
          .first();

        // Only full admin can change featured/approved status flags
        const featured = authRole === 'admin' && typeof body.featured === 'boolean'
          ? (body.featured ? 1 : 0)
          : (existingPoemRow ? existingPoemRow.featured : 0);
        const approved = authRole === 'admin' && typeof body.approved === 'boolean'
          ? (body.approved ? 1 : 0)
          : (existingPoemRow ? existingPoemRow.approved : 1);

        if (existingPoemRow) {
          await env.DB.prepare(
            `UPDATE poems SET title = ?, author = ?, language = ?, body = ?, featured = ?, approved = ?, updated_at = ?
             WHERE id = ?`
          )
            .bind(title, author, language, poemBody, featured, approved, now, poemId)
            .run();
        } else {
          await env.DB.prepare(
            `INSERT INTO poems (id, title, author, language, body, featured, approved, created_by, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          )
            .bind(poemId, title, author, language, poemBody, featured, approved, authRole, now, now)
            .run();
        }

        const updatedPoem = {
          id: poemId,
          title,
          author,
          language,
          body: poemBody,
          featured: Boolean(featured),
          approved: Boolean(approved),
          created_by: existingPoemRow ? existingPoemRow.created_by : authRole,
          created_at: existingPoemRow ? existingPoemRow.created_at : now,
          updated_at: now,
          isUser: !poemId.startsWith('seed-')
        };

        // Sync matching poem inside site_data (userPoems or starterPoems) if present
        const existingRow = await env.DB.prepare('SELECT data_json FROM site_data WHERE id = ?').bind('main').first();
        if (existingRow) {
          const siteData = JSON.parse(existingRow.data_json);
          if (Array.isArray(siteData.userPoems)) {
            const uIdx = siteData.userPoems.findIndex((p) => p.id === poemId);
            if (uIdx !== -1) {
              siteData.userPoems[uIdx] = { ...siteData.userPoems[uIdx], ...updatedPoem };
            }
          }
          if (siteData.locales) {
            VALID_LANGS.forEach((lang) => {
              const list = siteData.locales[lang] && siteData.locales[lang].starterPoems;
              if (Array.isArray(list)) {
                const sIdx = list.findIndex((p) => p.id === poemId);
                if (sIdx !== -1) {
                  list[sIdx] = { ...list[sIdx], title, author, language, body: poemBody, featured: Boolean(featured), approved: Boolean(approved) };
                }
              }
            });
          }
          await env.DB.prepare(
            'UPDATE site_data SET data_json = ?, updated_at = ?, updated_by = ? WHERE id = ?'
          )
            .bind(JSON.stringify(siteData), now, authRole, 'main')
            .run();
        }

        const poems = await listPoems(env.DB);
        return jsonResponse({ ok: true, poem: updatedPoem, poems });
      }

      // 6. POST /api/save
      if (pathname === '/api/save' && request.method === 'POST') {
        const body = await request.json().catch(() => null);
        if (!body || typeof body !== 'object') {
          return jsonResponse({ ok: false, error: 'Invalid JSON body.' }, 400);
        }

        const { role: authRole } = await resolveAuthRole(request, body, secret);
        if (!authRole) {
          return jsonResponse({ ok: false, error: 'Unauthorized. Please sign in again.' }, 401);
        }

        if (body.reset === true) {
          if (authRole !== 'admin') {
            return jsonResponse({ ok: false, error: 'Forbidden: Only admin can reset site data.' }, 403);
          }
          await env.DB.prepare('DELETE FROM site_data WHERE id = ?').bind('main').run();
          await env.DB.prepare('DELETE FROM poems').run();
          return jsonResponse({ ok: true, reset: true, updated_by: authRole });
        }

        const incomingData = body.siteData || body.data;
        if (!incomingData || typeof incomingData !== 'object' || !incomingData.locales) {
          return jsonResponse({ ok: false, error: 'Missing siteData payload.' }, 400);
        }

        const existingRow = await env.DB.prepare(
          'SELECT data_json FROM site_data WHERE id = ?'
        )
          .bind('main')
          .first();

        const existingData = existingRow ? JSON.parse(existingRow.data_json) : null;
        const mergedData = applyScopedMerge(authRole, existingData, incomingData);

        if (!mergedData) {
          return jsonResponse({ ok: false, error: 'Forbidden.' }, 403);
        }

        const serializedData = JSON.stringify(mergedData);
        if (serializedData.length > 950000) {
          return jsonResponse({
            ok: false,
            error: `Site data too large (${Math.round(serializedData.length / 1024)} KB) for D1 row limit. Please use smaller compressed images or external image URLs.`
          }, 413);
        }

        const now = new Date().toISOString();
        await env.DB.prepare(
          `INSERT INTO site_data (id, data_json, updated_at, updated_by)
           VALUES (?, ?, ?, ?)
           ON CONFLICT(id) DO UPDATE SET
             data_json = excluded.data_json,
             updated_at = excluded.updated_at,
             updated_by = excluded.updated_by`
        )
          .bind('main', serializedData, now, authRole)
          .run();

        return jsonResponse({
          ok: true,
          updated_at: now,
          updated_by: authRole,
          data: mergedData
        });
      }

      if (pathname === '/worker' || pathname.startsWith('/worker/') || pathname.startsWith('/.git')) {
        return jsonResponse({ ok: false, error: 'Not found.' }, 404);
      }

      if (env && env.ASSETS && !pathname.startsWith('/api/')) {
        return env.ASSETS.fetch(request);
      }

      return jsonResponse({ ok: false, error: 'Not found.' }, 404);
    } catch (err) {
      return jsonResponse({ ok: false, error: err.message || 'Server error.' }, 500);
    }
  }
};
