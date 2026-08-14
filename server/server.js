/* ============================================================
   THOOK — optional campaign server.

   Zero dependencies: Node's own http/fs only, so there is nothing to
   npm install. Serves web/ as a static site and adds a shared report
   store so the Wall of Stains is the same for everybody, instead of
   living in each visitor's browser.

     node server/server.js            → http://localhost:5173
     PORT=8080 node server/server.js

   The frontend probes /api/health on boot. If this server is running it
   uses the API; if you deploy web/ to any static host on its own, it
   silently falls back to localStorage and everything still works.
   ============================================================ */
'use strict';

const http = require('node:http');
const fs   = require('node:fs');
const fsp  = require('node:fs/promises');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const WEB  = path.join(ROOT, 'web');
const DATA = path.join(ROOT, 'data');
const DB   = path.join(DATA, 'reports.json');
const PORT = Number(process.env.PORT) || 5173;

const MAX_BODY   = 800 * 1024;   // a downscaled photo is ~60KB; this is generous
const MAX_ROWS   = 5000;
const RATE_MAX   = 20;           // posts per window, per IP
const RATE_WIN   = 60 * 1000;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css':  'text/css; charset=utf-8',
  '.js':   'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg':  'image/svg+xml',
  '.png':  'image/png',
  '.jpg':  'image/jpeg',
  '.ico':  'image/x-icon',
  '.txt':  'text/plain; charset=utf-8'
};

/* ---------- Store ---------- */
let reports = [];

async function load() {
  await fsp.mkdir(DATA, { recursive: true });
  try {
    // Strip a UTF-8 BOM before parsing. Windows editors (Notepad, PowerShell's
    // Set-Content, VS Code's "UTF-8 with BOM") add one, and JSON.parse rejects
    // it — which would otherwise throw away the whole store over three
    // invisible bytes the moment anyone hand-edited this file.
    const raw = (await fsp.readFile(DB, 'utf8')).replace(/^﻿/, '').trim();
    reports = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(reports)) reports = [];
  } catch (err) {
    if (err.code === 'ENOENT') {
      reports = [];
    } else {
      // Never silently drop data we failed to parse — keep a copy to fix by hand.
      const backup = DB + '.corrupt-' + Date.now();
      try { await fsp.copyFile(DB, backup); } catch (_) {}
      console.error(`[thook] could not parse ${DB}: ${err.message}`);
      console.error(`[thook] a copy was saved to ${backup}; starting empty.`);
      reports = [];
    }
  }
  console.log(`[thook] loaded ${reports.length} report(s)`);
}

let saving = null, dirty = false;
async function save() {
  if (saving) { dirty = true; return saving; }
  saving = (async () => {
    do {
      dirty = false;
      const tmp = DB + '.tmp';
      await fsp.writeFile(tmp, JSON.stringify(reports, null, 2));
      await fsp.rename(tmp, DB);          // atomic; never leaves a half-written DB
    } while (dirty);
  })().finally(() => { saving = null; });
  return saving;
}

/* ---------- Rate limit ---------- */
const hits = new Map();
function limited(ip) {
  const now = Date.now();
  const rec = hits.get(ip) || { n: 0, t: now };
  if (now - rec.t > RATE_WIN) { rec.n = 0; rec.t = now; }
  rec.n++;
  hits.set(ip, rec);
  if (hits.size > 5000) hits.clear();
  return rec.n > RATE_MAX;
}

/* ---------- Validation ---------- */
const SITUATIONS = ['vehicle','wall','transit','office','govt','market','bin','heritage'];

function clean(raw) {
  if (!raw || typeof raw !== 'object') return null;

  const city = String(raw.city || '').trim().slice(0, 60);
  if (!city) return null;

  const severity = Math.min(5, Math.max(1, parseInt(raw.severity, 10) || 1));
  const situation = SITUATIONS.includes(raw.situation) ? raw.situation : 'wall';
  const note = String(raw.note || '').trim().slice(0, 280);

  // Only accept an inline JPEG/PNG data URI, nothing else, nothing remote.
  let photo = null;
  if (typeof raw.photo === 'string' && /^data:image\/(jpeg|png);base64,/.test(raw.photo)) {
    if (raw.photo.length <= 600 * 1024) photo = raw.photo;
  }

  return {
    id: 'r_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8),
    createdAt: new Date().toISOString(),
    city, situation, severity, note, photo
  };
}

/* ---------- Helpers ---------- */
const json = (res, code, body) => {
  const s = JSON.stringify(body);
  res.writeHead(code, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(s),
    'Cache-Control': 'no-store'
  });
  res.end(s);
};

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', c => {
      size += c.length;
      if (size > MAX_BODY) { reject(new Error('too large')); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => {
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')); }
      catch (_) { reject(new Error('bad json')); }
    });
    req.on('error', reject);
  });
}

async function serveStatic(req, res, pathname) {
  let rel = decodeURIComponent(pathname);
  if (rel === '/' || rel === '') rel = '/index.html';

  // Resolve then confirm containment — blocks ../ traversal
  const target = path.resolve(WEB, '.' + rel);
  if (!target.startsWith(WEB + path.sep) && target !== WEB) {
    res.writeHead(403).end('Forbidden');
    return;
  }

  let stat;
  try { stat = await fsp.stat(target); }
  catch (_) { res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' })
                 .end('<h1>404</h1><p><a href="/">Back to THOOK</a></p>'); return; }

  if (stat.isDirectory()) return serveStatic(req, res, path.posix.join(rel, 'index.html'));

  const ext = path.extname(target).toLowerCase();

  // Code and markup must revalidate. Filenames here are not content-hashed
  // (there is no build step), so a long max-age would leave visitors running
  // a stale mix of old and new files after every deploy. 'no-cache' still
  // caches — it just checks with us first, and the ETag below makes that a
  // 304 rather than a re-download. Images are content-stable, so they keep a
  // real max-age.
  const revalidate = ['.html', '.js', '.css', '.json', '.webmanifest'].includes(ext);
  const etag = `W/"${stat.size.toString(16)}-${stat.mtimeMs.toString(36)}"`;

  if (req.headers['if-none-match'] === etag) {
    res.writeHead(304, { ETag: etag, 'Cache-Control': revalidate ? 'no-cache' : 'public, max-age=86400' });
    return res.end();
  }

  res.writeHead(200, {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Content-Length': stat.size,
    'Cache-Control': revalidate ? 'no-cache' : 'public, max-age=86400',
    'ETag': etag,
    'X-Content-Type-Options': 'nosniff'
  });
  fs.createReadStream(target).pipe(res);
}

/* ---------- Server ---------- */
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const ip = req.socket.remoteAddress || 'unknown';

  try {
    if (url.pathname === '/api/health') {
      return json(res, 200, { ok: true, mode: 'api', reports: reports.length });
    }

    if (url.pathname === '/api/reports' && req.method === 'GET') {
      const limit = Math.min(500, parseInt(url.searchParams.get('limit'), 10) || 300);
      return json(res, 200, reports.slice(0, limit));
    }

    if (url.pathname === '/api/reports' && req.method === 'POST') {
      if (limited(ip)) return json(res, 429, { error: 'Slow down a moment.' });

      let raw;
      try { raw = await readBody(req); }
      catch (e) { return json(res, 400, { error: e.message }); }

      const row = clean(raw);
      if (!row) return json(res, 400, { error: 'A city is required.' });

      reports.unshift(row);
      if (reports.length > MAX_ROWS) reports.length = MAX_ROWS;
      save().catch(e => console.error('[thook] save failed:', e.message));
      return json(res, 201, row);
    }

    if (url.pathname.startsWith('/api/')) return json(res, 404, { error: 'No such endpoint.' });

    return serveStatic(req, res, url.pathname);

  } catch (err) {
    console.error('[thook]', err);
    if (!res.headersSent) json(res, 500, { error: 'Something broke on our side.' });
  }
});

load().then(() => {
  server.listen(PORT, () => {
    console.log(`\n  TH**K — TERI MKC`);
    console.log(`  Thook Elimination Revolution of India\n`);
    console.log(`  → http://localhost:${PORT}\n`);
    console.log(`  Reports are stored in ${path.relative(process.cwd(), DB)}`);
    console.log(`  Stop with Ctrl+C\n`);
  });
});

for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, async () => {
    console.log('\n[thook] saving and shutting down…');
    try { await save(); } catch (_) {}
    process.exit(0);
  });
}
