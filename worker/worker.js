/**
 * Cloudflare Worker for FOLIO — Literary, Language & Culture Hub
 * Endpoints:
 *   GET  /api/data  -> Fetch siteData JSON from Cloudflare D1 (id = 'main')
 *   POST /api/login -> Authenticate role-based editors & issue signed HMAC token
 *   POST /api/save  -> Verify auth & enforce server-side role scoping before saving to D1
 */

const ROLE_CREDENTIALS = {
  admin: 'Admin@1972',
  user1: 'user1234',
  sreegovind: 'johnyhotboy',
  gayathri: 'pyruvate1234'
};

const VALID_LANGS = ['ml', 'hi', 'de', 'en', 'fr'];
const TOKEN_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Access-Control-Max-Age': '86400'
};

function jsonResponse(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...CORS_HEADERS
    }
  });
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

function applyScopedMerge(role, existingData, incomingData) {
  if (role === 'admin') {
    return incomingData;
  }

  // If DB is empty on first save, bootstrap base structure from incomingData
  const base = existingData && existingData.locales ? existingData : JSON.parse(JSON.stringify(incomingData));

  if (role === 'user1') {
    // user1 can ONLY update Section 02 (learnCards + learn.kicker / learn.title)
    VALID_LANGS.forEach((lang) => {
      const incLocale = incomingData.locales && incomingData.locales[lang];
      const baseLocale = base.locales && base.locales[lang];
      if (!incLocale || !baseLocale) return;

      if (Array.isArray(incLocale.learnCards)) {
        baseLocale.learnCards = incLocale.learnCards;
      }
      if (incLocale.ui && baseLocale.ui) {
        if (typeof incLocale.ui['learn.kicker'] === 'string') {
          baseLocale.ui['learn.kicker'] = incLocale.ui['learn.kicker'];
        }
        if (typeof incLocale.ui['learn.title'] === 'string') {
          baseLocale.ui['learn.title'] = incLocale.ui['learn.title'];
        }
      }
    });
    return base;
  }

  if (role === 'sreegovind') {
    // sreegovind can ONLY update Hindi ('hi') content
    if (incomingData.locales && incomingData.locales.hi) {
      base.locales.hi = incomingData.locales.hi;
    }
    return base;
  }

  if (role === 'gayathri') {
    // gayathri can ONLY update English ('en') content
    if (incomingData.locales && incomingData.locales.en) {
      base.locales.en = incomingData.locales.en;
    }
    return base;
  }

  return null;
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

      if (!env || !env.DB) {
        return jsonResponse({ ok: false, error: 'D1 database binding "DB" is not configured.' }, 500);
      }

      // 1. GET /api/data
      if (pathname === '/api/data' && request.method === 'GET') {
        const row = await env.DB.prepare(
          'SELECT data_json, updated_at, updated_by FROM site_data WHERE id = ?'
        )
          .bind('main')
          .first();

        if (!row) {
          return jsonResponse({ ok: true, data: null });
        }

        return jsonResponse({
          ok: true,
          data: JSON.parse(row.data_json),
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

      // 3. POST /api/save
      if (pathname === '/api/save' && request.method === 'POST') {
        const body = await request.json().catch(() => null);
        if (!body || typeof body !== 'object') {
          return jsonResponse({ ok: false, error: 'Invalid JSON body.' }, 400);
        }

        // Authenticate via Bearer token OR username/password payload
        let authRole = null;
        const authHeader = request.headers.get('Authorization') || '';
        if (authHeader.startsWith('Bearer ')) {
          const tokenPayload = await verifyToken(authHeader.slice(7).trim(), secret);
          if (tokenPayload) authRole = tokenPayload.role;
        }
        if (!authRole && body.username && body.password) {
          authRole = authenticateCredentials(body.username, body.password);
        }

        if (!authRole) {
          return jsonResponse({ ok: false, error: 'Unauthorized.' }, 401);
        }

        if (body.reset === true) {
          if (authRole !== 'admin') {
            return jsonResponse({ ok: false, error: 'Forbidden.' }, 403);
          }
          await env.DB.prepare('DELETE FROM site_data WHERE id = ?').bind('main').run();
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

        const now = new Date().toISOString();
        await env.DB.prepare(
          `INSERT INTO site_data (id, data_json, updated_at, updated_by)
           VALUES (?, ?, ?, ?)
           ON CONFLICT(id) DO UPDATE SET
             data_json = excluded.data_json,
             updated_at = excluded.updated_at,
             updated_by = excluded.updated_by`
        )
          .bind('main', JSON.stringify(mergedData), now, authRole)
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
