/* ============================================================
   WALL OF STAINS — leaderboard, abstract constellation, live feed.

   The graphic is a scatter of dots sized by report count. There is no
   coastline, no border, no landmass and no state line anywhere in it,
   which is intentional: an inaccurate map of India is a legal problem
   in India, and a dot-field makes the same point without going near it.
   ============================================================ */
TK.onReady(async function () {
  'use strict';

  const host = document.getElementById('wall');
  if (!host) return;

  const $ = id => document.getElementById(id);
  const feedEl   = $('feed');
  const leaderEl = $('leaderboard');
  const svgEl    = $('constellation');
  const statsEl  = $('wall-stats');
  const filterEl = $('filter-situation');
  const demoNote = $('demo-note');

  let reports = await TK.seedIfEmpty();

  /* ---------- Filter control ---------- */
  filterEl.innerHTML =
    `<label class="chip"><input type="radio" name="f" value="all" checked><span>Everything</span></label>` +
    TK.SITUATIONS.map(s =>
      `<label class="chip"><input type="radio" name="f" value="${s.id}"><span>${s.emoji} ${s.label}</span></label>`
    ).join('');
  filterEl.addEventListener('change', () => render());

  function currentFilter() {
    return filterEl.querySelector('input[name="f"]:checked')?.value || 'all';
  }

  /* ---------- Renderers ---------- */
  function render() {
    const f = currentFilter();
    const rows = f === 'all' ? reports : reports.filter(r => r.situation === f);

    renderStats(rows);
    renderLeaderboard(rows);
    renderConstellation(rows);
    renderFeed(rows);

    const anyDemo = reports.some(r => r.demo);
    demoNote.hidden = !anyDemo;
  }

  function renderStats(rows) {
    const cities = new Set(rows.map(r => r.city)).size;
    const avg = rows.length
      ? (rows.reduce((s, r) => s + (r.severity || 1), 0) / rows.length).toFixed(1)
      : '0.0';
    const worst = rows.filter(r => r.severity >= 4).length;
    const binOnes = rows.filter(r => r.situation === 'bin').length;

    const s = (n, one, many) => (n === 1 ? one : many);

    statsEl.innerHTML = [
      [TK.fmt(rows.length), s(rows.length, 'report logged', 'reports logged')],
      [TK.fmt(cities), s(cities, 'city affected', 'cities affected')],
      [avg + ' / 5', 'average severity'],
      [TK.fmt(binOnes), s(binOnes, 'was next to a working bin', 'were next to a working bin')]
    ].map(([n, l]) => `
      <div class="card card--ink stat">
        <div class="stat__num">${n}</div>
        <div class="stat__label">${l}</div>
      </div>`).join('');

    if (worst) {
      statsEl.insertAdjacentHTML('beforeend', `
        <div class="card card--ink stat">
          <div class="stat__num">${TK.fmt(worst)}</div>
          <div class="stat__label">${s(worst, 'was', 'were')} rated "wall art" or worse</div>
        </div>`);
    }
  }

  function tally(rows) {
    const m = new Map();
    rows.forEach(r => m.set(r.city, (m.get(r.city) || 0) + 1));
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }

  function renderLeaderboard(rows) {
    const ranked = tally(rows).slice(0, 12);
    if (!ranked.length) { leaderEl.innerHTML = '<p>No reports match that filter yet.</p>'; return; }
    const max = ranked[0][1];

    leaderEl.innerHTML = ranked.map(([city, n], i) => `
      <div class="leader__row">
        <span class="leader__rank">${i + 1}</span>
        <span class="leader__city">${TK.esc(city)}</span>
        <span class="leader__bar"><span class="leader__fill" data-w="${(n / max) * 100}"></span></span>
        <span class="leader__val">${TK.fmt(n)}</span>
      </div>`).join('');

    // Let the bars animate in from zero. Deliberately a timeout rather than
    // requestAnimationFrame: rAF is paused in background tabs and starved in
    // some embedded webviews, and a bar stuck at 0% reads as "no data" rather
    // than "not animated yet". A timer always fires.
    setTimeout(() => {
      leaderEl.querySelectorAll('.leader__fill').forEach(b => { b.style.width = b.dataset.w + '%'; });
    }, 40);
  }

  function renderConstellation(rows) {
    const counts = new Map(tally(rows));
    const max = Math.max(1, ...counts.values());

    const dots = TK.CITIES.map(c => {
      const n = counts.get(c.name) || 0;
      const r = n ? 4 + Math.sqrt(n / max) * 20 : 2.5;
      const op = n ? 0.35 + (n / max) * 0.65 : 0.18;
      const fill = n ? '#A61B2B' : '#4A423A';
      const halo = n
        ? `<circle cx="${c.x}" cy="${c.y}" r="${r + 7}" fill="#FF6B1A" opacity="${op * 0.16}"/>`
        : '';
      return `${halo}
        <circle cx="${c.x}" cy="${c.y}" r="${r}" fill="${fill}" opacity="${op}">
          <title>${TK.esc(c.name)}: ${TK.fmt(n)} report${n === 1 ? '' : 's'}</title>
        </circle>`;
    }).join('');

    // Label only the heaviest few, so it stays readable.
    const top = tally(rows).slice(0, 6).map(([name]) => name);
    const labels = TK.CITIES.filter(c => top.includes(c.name)).map(c => `
      <text x="${c.x + 13}" y="${c.y + 4}" fill="#FFF8EC" font-size="11"
            font-family="Inter, sans-serif" font-weight="700" opacity=".85">${TK.esc(c.name)}</text>`).join('');

    svgEl.innerHTML = `
      <rect width="360" height="460" fill="none"/>
      <g>${dots}</g>
      <g>${labels}</g>`;
  }

  function renderFeed(rows) {
    const recent = rows.slice(0, 30);
    if (!recent.length) { feedEl.innerHTML = '<p>Nothing here yet. Be the first to file one.</p>'; return; }

    feedEl.innerHTML = recent.map(r => {
      const sit = TK.SITUATIONS.find(s => s.id === r.situation) || { emoji: '📍', label: 'Public place' };
      const sevLabel = (TK.SEVERITY[(r.severity || 1) - 1] || {}).label || '';
      return `
        <article class="report-card">
          <div class="report-card__top">
            <div>
              <div class="report-card__city">${TK.esc(r.city)}</div>
              <div class="report-card__meta">${sit.emoji} ${TK.esc(sit.label)} · ${TK.timeAgo(r.createdAt)}</div>
            </div>
            ${r.demo ? '<span class="tag tag--saffron" style="font-size:.6rem">Sample</span>' : ''}
          </div>
          ${r.photo ? `<img src="${r.photo}" alt="Photo of a stain reported in ${TK.esc(r.city)}" loading="lazy">` : ''}
          <div class="report-card__sev" title="${TK.esc(sevLabel)}">${'🔴'.repeat(r.severity || 1)}</div>
          <div class="report-card__meta">${TK.esc(sevLabel)}</div>
          ${r.note ? `<p class="report-card__note">“${TK.esc(r.note)}”</p>` : ''}
        </article>`;
    }).join('');
  }

  /* ---------- Clear local data ---------- */
  const clearBtn = $('clear-local');
  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      if (!confirm('Delete every report stored in this browser? This cannot be undone.')) return;
      localStorage.removeItem('thook.reports.v1');
      reports = [];
      render();
      TK.toast('Local reports cleared.');
    });
  }

  render();
});
