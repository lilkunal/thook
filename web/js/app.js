/* ============================================================
   TH**K — shared runtime.
   Injects nav + footer, owns the data layer, toasts, and PWA install.
   Works with zero backend (localStorage) and upgrades itself to the
   Node API automatically if /api/health answers.
   ============================================================ */
(function () {
  'use strict';

  const TK = (window.TK = {});

  /* ---------- Brand constants ---------- */
  TK.BRAND = {
    name: 'TH**K',
    sub: 'TERI MKC',
    backronym: [
      ['T', 'hook'], ['E', 'limination'], ['R', 'evolution of'], ['I', 'ndia'],
      ['M', 'ission'], ['K', 'eep it'], ['C', 'lean']
    ]
  };

  /* Assumptions behind the live counter. Shown on the page on purpose —
     this is a back-of-the-envelope estimate, not a survey, and we say so. */
  TK.ESTIMATE = {
    spitters: 150e6,      // people who spit in public on a given day (conservative)
    perDay: 4,            // times each, per day
    get perSecond() { return (this.spitters * this.perDay) / 86400; } // ≈ 6,944/sec
  };

  const NAV = [
    { href: 'index.html',  label: 'Home' },
    { href: 'report.html', label: 'Report a Thook' },
    { href: 'wall.html',   label: 'Wall of Stains' },
    { href: 'gyaan.html',  label: 'Thook Gyaan' },
    { href: 'why.html',    label: 'Why It Matters' },
    { href: 'pledge.html', label: 'Take the Pledge' }
  ];

  const MARQUEE = [
    'Sadak aapki nahi hai · The road is not yours',
    'Thook ek second · Daag bees saal',
    'Aim high in life, not on walls',
    'India = 25% of the world’s TB cases',
    '₹1,200 crore a year just to wash it off',
    'Report the stain, not the person',
    'Swachh Bharat starts 6 inches from your nose'
  ];

  /* ---------- Small helpers ---------- */
  const el = (tag, attrs = {}, kids = []) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'class') n.className = v;
      else if (k === 'html') n.innerHTML = v;
      else if (k === 'text') n.textContent = v;
      else if (v !== null && v !== undefined) n.setAttribute(k, v);
    }
    (Array.isArray(kids) ? kids : [kids]).forEach(c => c && n.appendChild(c));
    return n;
  };
  TK.el = el;
  TK.esc = s => String(s == null ? '' : s).replace(/[&<>"']/g,
    c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  TK.fmt = n => Math.floor(n).toLocaleString('en-IN');
  TK.pick = a => a[Math.floor(Math.random() * a.length)];

  TK.timeAgo = iso => {
    const s = (Date.now() - new Date(iso).getTime()) / 1000;
    if (s < 60) return 'just now';
    const mins = s / 60;      if (mins < 60) return `${Math.floor(mins)} min ago`;
    const hrs = mins / 60;    if (hrs < 24)  return `${Math.floor(hrs)} hr ago`;
    const days = hrs / 24;    if (days < 30) return `${Math.floor(days)} d ago`;
    return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  };

  /* ---------- Cities ----------
     x/y are poster coordinates in an abstract 0-360 x 0-460 field, used only
     to lay out the constellation graphic. That graphic is deliberately NOT a
     geographic map: no coastline, no borders, no landmass — just dots. So
     nothing the site draws can be read as a depiction of national boundaries.
     lat/lon are real, and are used only to snap "use my location" to the
     nearest listed city. Coordinates never leave the device. */
  TK.CITIES = [
    { name: 'Delhi',              x: 141, y: 112, lat: 28.61, lon: 77.21 },
    { name: 'Mumbai',             x: 86,  y: 216, lat: 19.08, lon: 72.88 },
    { name: 'Kolkata',            x: 262, y: 183, lat: 22.57, lon: 88.36 },
    { name: 'Chennai',            x: 205, y: 301, lat: 13.08, lon: 80.27 },
    { name: 'Bengaluru',          x: 161, y: 316, lat: 12.97, lon: 77.59 },
    { name: 'Hyderabad',          x: 168, y: 256, lat: 17.39, lon: 78.49 },
    { name: 'Pune',               x: 101, y: 231, lat: 18.52, lon: 73.86 },
    { name: 'Ahmedabad',          x: 79,  y: 176, lat: 23.02, lon: 72.57 },
    { name: 'Jaipur',             x: 118, y: 126, lat: 26.91, lon: 75.79 },
    { name: 'Lucknow',            x: 181, y: 121, lat: 26.85, lon: 80.95 },
    { name: 'Kanpur',             x: 169, y: 131, lat: 26.45, lon: 80.33 },
    { name: 'Patna',              x: 228, y: 141, lat: 25.59, lon: 85.14 },
    { name: 'Bhopal',             x: 141, y: 171, lat: 23.26, lon: 77.41 },
    { name: 'Indore',             x: 119, y: 176, lat: 22.72, lon: 75.86 },
    { name: 'Nagpur',             x: 166, y: 196, lat: 21.15, lon: 79.09 },
    { name: 'Varanasi',           x: 201, y: 141, lat: 25.32, lon: 82.97 },
    { name: 'Surat',              x: 86,  y: 196, lat: 21.17, lon: 72.83 },
    { name: 'Chandigarh',         x: 131, y: 81,  lat: 30.73, lon: 76.78 },
    { name: 'Guwahati',           x: 305, y: 141, lat: 26.14, lon: 91.74 },
    { name: 'Kochi',              x: 151, y: 371, lat: 9.93,  lon: 76.27 },
    { name: 'Coimbatore',         x: 164, y: 346, lat: 11.02, lon: 76.96 },
    { name: 'Visakhapatnam',      x: 216, y: 236, lat: 17.69, lon: 83.22 },
    { name: 'Bhubaneswar',        x: 236, y: 206, lat: 20.30, lon: 85.82 },
    { name: 'Ranchi',             x: 229, y: 166, lat: 23.34, lon: 85.31 },
    { name: 'Jodhpur',            x: 91,  y: 141, lat: 26.24, lon: 73.02 },
    { name: 'Amritsar',           x: 119, y: 71,  lat: 31.63, lon: 74.87 },
    { name: 'Ludhiana',           x: 125, y: 79,  lat: 30.90, lon: 75.86 },
    { name: 'Agra',               x: 151, y: 126, lat: 27.18, lon: 78.01 },
    { name: 'Thiruvananthapuram', x: 161, y: 401, lat: 8.52,  lon: 76.94 },
    { name: 'Madurai',            x: 181, y: 376, lat: 9.93,  lon: 78.12 },
    { name: 'Raipur',             x: 191, y: 196, lat: 21.25, lon: 81.63 },
    { name: 'Dehradun',           x: 153, y: 89,  lat: 30.32, lon: 78.03 },
    { name: 'Srinagar',           x: 131, y: 36,  lat: 34.08, lon: 74.80 },
    { name: 'Panaji',             x: 109, y: 271, lat: 15.50, lon: 73.83 },
    { name: 'Mysuru',             x: 156, y: 336, lat: 12.30, lon: 76.64 },
    { name: 'Vadodara',           x: 89,  y: 181, lat: 22.31, lon: 73.18 },
    { name: 'Rajkot',             x: 63,  y: 181, lat: 22.30, lon: 70.80 },
    { name: 'Jamshedpur',         x: 240, y: 175, lat: 22.80, lon: 86.20 },
    { name: 'Shillong',           x: 297, y: 152, lat: 25.58, lon: 91.89 },
    { name: 'Imphal',             x: 325, y: 160, lat: 24.82, lon: 93.94 }
  ];

  /* Nearest listed city to a lat/lon, by great-circle distance. */
  TK.nearestCity = function (lat, lon) {
    const R = 6371, rad = d => d * Math.PI / 180;
    let best = null, bestD = Infinity;
    TK.CITIES.forEach(c => {
      const dLat = rad(c.lat - lat), dLon = rad(c.lon - lon);
      const a = Math.sin(dLat / 2) ** 2 +
                Math.cos(rad(lat)) * Math.cos(rad(c.lat)) * Math.sin(dLon / 2) ** 2;
      const d = 2 * R * Math.asin(Math.sqrt(a));
      if (d < bestD) { bestD = d; best = c; }
    });
    return { city: best, km: bestD };
  };

  /* Situations, not people. Every option describes a PLACE or a MOMENT —
     never a caste, religion, region, or job title. The whole point is that
     this behaviour crosses every one of those lines. */
  TK.SITUATIONS = [
    { id: 'vehicle',  label: 'Drive-by from a vehicle', emoji: '🚗' },
    { id: 'wall',     label: 'Wall / corner / staircase', emoji: '🧱' },
    { id: 'transit',  label: 'Metro, bus stop or platform', emoji: '🚇' },
    { id: 'office',   label: 'Office building or lift', emoji: '🏢' },
    { id: 'govt',     label: 'Govt office or hospital', emoji: '🏥' },
    { id: 'market',   label: 'Market or footpath', emoji: '🛒' },
    { id: 'bin',      label: 'Right next to a working dustbin', emoji: '🗑️' },
    { id: 'heritage', label: 'Monument or heritage site', emoji: '🕌' }
  ];

  TK.SEVERITY = [
    { v: 1, label: 'Chhoti si pichkari',   note: 'A modest contribution. Still not okay.' },
    { v: 2, label: 'Standard issue',       note: 'The national default. Every 10 metres.' },
    { v: 3, label: 'Fountain mode',        note: 'Pedestrians took evasive action.' },
    { v: 4, label: 'Wall art, commissioned',note: 'This one is going to outlive us all.' },
    { v: 5, label: 'Full crime scene',     note: 'Forensics could date it. Archaeology, even.' }
  ];

  /* ---------- Data layer: API if present, localStorage otherwise ---------- */
  const LS_KEY = 'thook.reports.v1';
  const LS_PLEDGE = 'thook.pledge.v1';

  TK.mode = 'local';   // flips to 'api' if the server answers

  /* Relative, not root-absolute. GitHub Pages serves a project repo from a
     subpath (/thook/), where '/api/health' would escape the site entirely and
     hit the user's root domain. Relative keeps every request inside whatever
     directory the site is deployed under. */
  const API = 'api/';

  TK.detectApi = async function () {
    try {
      const r = await fetch(API + 'health', { method: 'GET' });
      if (r.ok) { TK.mode = 'api'; return true; }
    } catch (_) { /* offline / static hosting — expected */ }
    TK.mode = 'local';
    return false;
  };

  const readLocal = () => {
    try { return JSON.parse(localStorage.getItem(LS_KEY) || '[]'); }
    catch (_) { return []; }
  };
  const writeLocal = rows => {
    try { localStorage.setItem(LS_KEY, JSON.stringify(rows.slice(0, 400))); }
    catch (_) { TK.toast('Storage full — oldest reports dropped.', true); }
  };

  TK.getReports = async function () {
    if (TK.mode === 'api') {
      try {
        const r = await fetch(API + 'reports');
        if (r.ok) return await r.json();
      } catch (_) { TK.mode = 'local'; }
    }
    return readLocal();
  };

  TK.addReport = async function (report) {
    const row = Object.assign({
      id: 'r_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
      createdAt: new Date().toISOString()
    }, report);

    if (TK.mode === 'api') {
      try {
        const r = await fetch(API + 'reports', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(row)
        });
        if (r.ok) return await r.json();
      } catch (_) { TK.mode = 'local'; }
    }
    const rows = readLocal();
    rows.unshift(row);
    writeLocal(rows);
    return row;
  };

  TK.pledgeCount = () => {
    try { return JSON.parse(localStorage.getItem(LS_PLEDGE) || 'null'); }
    catch (_) { return null; }
  };
  TK.savePledge = name => {
    const rec = { name: name || 'Anonymous', at: new Date().toISOString() };
    try { localStorage.setItem(LS_PLEDGE, JSON.stringify(rec)); } catch (_) {}
    return rec;
  };

  /* ---------- Seed data ----------
     Clearly flagged demo rows so an empty wall still demonstrates the idea.
     Every seeded row carries demo:true and renders with a SAMPLE badge —
     nobody should ever mistake these for real reports.

     Only ever seeds in local mode. When a campaign server is connected the
     wall must show exactly what the server holds, empty or not — inventing
     rows the server has never heard of would make the two views disagree
     the moment anything real got filed. */
  TK.seedIfEmpty = async function () {
    const existing = await TK.getReports();
    if (existing.length || TK.mode === 'api') return existing;

    const notes = [
      'Right below a "Swachh Bharat" poster. The irony was audible.',
      'Missed the dustbin by four feet. The dustbin was empty.',
      'From a moving car. Window went down, window went up.',
      'Staircase landing between the 2nd and 3rd floor. Every single day.',
      'Ten steps from the ticket counter of a brand new station.',
      'Outside a hospital gate. Outside a hospital gate.',
      'Fresh paint on the wall lasted about six days.',
      'Lift button panel. Somebody has to press that.',
      'Corner of the parking lot, the one everyone avoids walking through.',
      'Platform edge, right onto the track bed.',
      'While waiting at a red light, out of an SUV, in a pressed shirt.',
      'Next to the flower stall. The flowers deserved better.'
    ];
    const spread = [
      ['Delhi', 34], ['Mumbai', 28], ['Kolkata', 24], ['Lucknow', 19], ['Patna', 17],
      ['Kanpur', 15], ['Jaipur', 14], ['Bengaluru', 12], ['Hyderabad', 11], ['Chennai', 9],
      ['Pune', 9], ['Ahmedabad', 8], ['Varanasi', 8], ['Bhopal', 6], ['Nagpur', 6],
      ['Indore', 5], ['Guwahati', 5], ['Surat', 4], ['Ranchi', 4], ['Kochi', 3]
    ];

    const rows = [];
    let t = Date.now();
    spread.forEach(([city, n]) => {
      for (let i = 0; i < n; i++) {
        t -= Math.random() * 5.4e6;
        const sit = TK.pick(TK.SITUATIONS);
        rows.push({
          id: 'seed_' + city.toLowerCase() + '_' + i,
          demo: true,
          city,
          situation: sit.id,
          severity: 1 + Math.floor(Math.random() * 5),
          note: Math.random() < 0.34 ? TK.pick(notes) : '',
          createdAt: new Date(t).toISOString()
        });
      }
    });
    rows.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    writeLocal(rows);
    return rows;
  };

  /* ---------- Toast ---------- */
  let toastNode, toastTimer;
  TK.toast = function (msg, bad) {
    if (!toastNode) {
      toastNode = el('div', { class: 'toast', role: 'status', 'aria-live': 'polite' });
      document.body.appendChild(toastNode);
    }
    toastNode.textContent = msg;
    toastNode.className = 'toast is-on' + (bad ? ' toast--bad' : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toastNode.className = 'toast'; }, 3600);
  };

  /* ---------- Chrome: nav + footer ---------- */
  /* Inline copy of assets/logo-mark.svg. Kept in sync by hand — it is inlined
     rather than <img>-ed so the nav mark paints with the first byte of HTML
     instead of flashing in one request later. */
  const markSvg = `<svg viewBox="0 0 120 120" class="lockup__mark" aria-hidden="true">
    <defs>
      <linearGradient id="nv-t" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#FF8A2B"/><stop offset="38%" stop-color="#FF6B1A"/>
        <stop offset="62%" stop-color="#12A45E"/><stop offset="100%" stop-color="#0B7A42"/>
      </linearGradient>
    </defs>
    <circle cx="60" cy="60" r="45" fill="none" stroke="#0E0D0B" stroke-width="19"/>
    <circle cx="60" cy="60" r="45" fill="none" stroke="url(#nv-t)" stroke-width="12"/>
    <path d="M60 28 C60 28 81 51 81 64 A21 21 0 1 1 39 64 C39 51 60 28 60 28 Z" fill="#FFF8EC"/>
    <path d="M60 28 C60 28 81 51 81 64 A21 21 0 1 1 39 64 C39 51 60 28 60 28 Z"
          fill="none" stroke="#0E0D0B" stroke-width="4.5" stroke-linejoin="round"/>
    <g transform="rotate(45 60 60)">
      <rect x="13" y="51" width="94" height="18" rx="2.5" fill="#0E0D0B"/>
      <rect x="16" y="53.5" width="88" height="13" rx="2" fill="#A61B2B"/>
    </g>
  </svg>`;

  TK.lockupHTML = (extraClass = '') => `
    <a class="lockup ${extraClass}" href="index.html" aria-label="THOOK — Teri MKC, home">
      ${markSvg}
      <span class="lockup__text">
        <span class="lockup__name">TH<span class="lockup__drops"><i></i><i></i></span>K</span>
        <span class="lockup__sub">TERI MKC</span>
      </span>
    </a>`;

  function buildChrome() {
    const here = (location.pathname.split('/').pop() || 'index.html').toLowerCase();

    /* Nav */
    const navHost = document.querySelector('[data-tk-nav]');
    if (navHost) {
      navHost.className = 'nav';
      navHost.innerHTML = `
        <div class="tiranga-bar"></div>
        <div class="wrap nav__inner">
          ${TK.lockupHTML()}
          <button class="nav__toggle" aria-expanded="false" aria-controls="tk-nav-links"
                  aria-label="Toggle menu">&#9776;</button>
          <nav id="tk-nav-links" class="nav__links" aria-label="Main">
            ${NAV.map(n => `<a href="${n.href}"${n.href === here ? ' aria-current="page"' : ''}>${n.label}</a>`).join('')}
          </nav>
        </div>`;
      const btn = navHost.querySelector('.nav__toggle');
      const links = navHost.querySelector('.nav__links');
      btn.addEventListener('click', () => {
        const open = links.classList.toggle('is-open');
        btn.setAttribute('aria-expanded', String(open));
      });
    }

    /* Marquee bands */
    document.querySelectorAll('[data-tk-marquee]').forEach(host => {
      const line = MARQUEE.map(t => `<span>${t}</span><span aria-hidden="true">&#9679;</span>`).join('');
      host.className = 'marquee';
      host.innerHTML = `<div class="marquee__track" aria-label="Campaign slogans">${line}${line}</div>`;
    });

    /* Footer */
    const footHost = document.querySelector('[data-tk-footer]');
    if (footHost) {
      footHost.className = 'footer';
      footHost.innerHTML = `
        <div class="wrap">
          <div class="footer__grid">
            <div>
              ${TK.lockupHTML()}
              <p style="margin-top:1rem;max-width:38ch;color:#CFC3AE">
                A citizen awareness campaign against public spitting in India.
                We are loud, we are rude, and we are extremely serious about the actual point.
              </p>
            </div>
            <div>
              <h4>The Campaign</h4>
              <ul>${NAV.map(n => `<li><a href="${n.href}">${n.label}</a></li>`).join('')}</ul>
            </div>
            <div>
              <h4>Ground Rules</h4>
              <ul>
                <li>Photograph the stain, never a person</li>
                <li>No names, no faces, no number plates</li>
                <li>Never confront anyone — it is not worth it</li>
                <li>Shame the habit, not the human</li>
              </ul>
            </div>
          </div>
          <div class="footer__legal">
            <p><strong>What the name means:</strong> TERI MKC =
            <strong>T</strong>hook <strong>E</strong>limination <strong>R</strong>evolution of
            <strong>I</strong>ndia &mdash; <strong>M</strong>ission: <strong>K</strong>eep it
            <strong>C</strong>lean. Whatever else you thought it stood for is a you problem.</p>
            <p>Reports are stored on your own device unless a campaign server is connected.
            Nothing here is legal or medical advice. Statistics are attributed on the
            <a href="why.html">Why It Matters</a> page &mdash; verify them before quoting us in a
            newspaper.</p>
            <p style="margin:0">Built by citizens who are tired of looking down while walking.</p>
          </div>
        </div>`;
    }
  }

  /* ---------- PWA install ---------- */
  let deferredPrompt = null;
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    deferredPrompt = e;
    const bar = document.querySelector('[data-tk-install]');
    if (bar) bar.classList.add('is-on');
  });

  function wireInstall() {
    const bar = document.querySelector('[data-tk-install]');
    if (!bar) return;
    bar.innerHTML = `<span><strong>Install THOOK</strong><br><small>Report from your home screen</small></span>
      <button class="btn btn--sm btn--danger" type="button" data-act="go">Install</button>
      <button class="btn btn--sm btn--ghost" type="button" data-act="no"
              style="color:var(--ink);border-color:var(--ink)">Later</button>`;
    bar.addEventListener('click', async e => {
      const act = e.target.closest('[data-act]')?.dataset.act;
      if (act === 'no') return bar.classList.remove('is-on');
      if (act === 'go' && deferredPrompt) {
        deferredPrompt.prompt();
        await deferredPrompt.userChoice;
        deferredPrompt = null;
        bar.classList.remove('is-on');
      }
    });
  }

  /* ---------- Reveal on scroll ---------- */
  function wireReveal() {
    const targets = document.querySelectorAll('[data-reveal]');
    if (!targets.length) return;
    if (!('IntersectionObserver' in window) ||
        matchMedia('(prefers-reduced-motion: reduce)').matches) {
      targets.forEach(t => t.style.opacity = 1);
      return;
    }
    targets.forEach(t => {
      t.style.opacity = 0;
      t.style.transform = 'translateY(22px)';
      t.style.transition = 'opacity .6s ease, transform .6s ease';
    });
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (!en.isIntersecting) return;
        en.target.style.opacity = 1;
        en.target.style.transform = 'none';
        io.unobserve(en.target);
      });
    }, { threshold: 0.12 });
    targets.forEach(t => io.observe(t));
  }

  /* ---------- Boot ----------
     Readiness has to be idempotent, not a one-shot event. Boot finishes after
     an await on /api/health, and that can resolve from cache before the deferred
     page scripts have even run — in which case a plain 'tk:ready' listener
     registers too late and the page silently renders nothing. So we keep the
     event (inline scripts parse before this file and rely on it) AND expose a
     flag-checked TK.onReady for anything that loads after us. */
  TK.isReady = false;

  TK.onReady = function (cb) {
    if (TK.isReady) cb();
    else document.addEventListener('tk:ready', cb, { once: true });
  };

  TK.ready = (async function boot() {
    if (document.readyState === 'loading') {
      await new Promise(r => document.addEventListener('DOMContentLoaded', r, { once: true }));
    }
    buildChrome();
    wireInstall();
    wireReveal();
    await TK.detectApi();

    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    }
    TK.isReady = true;
    document.dispatchEvent(new CustomEvent('tk:ready'));
  })();
})();
