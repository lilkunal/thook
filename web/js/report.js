/* ============================================================
   REPORT A THOOK — the app half of the campaign.

   Privacy posture, deliberately strict:
   - The photo is re-encoded through a canvas, which strips ALL EXIF,
     including embedded GPS. Nothing about the camera or the location
     survives into what we store.
   - Location is snapped to the nearest major city and only the city
     NAME is kept. Raw coordinates are used for one calculation and
     then discarded — they are never stored, never transmitted.
   - There is no field for a name, a face, or a number plate, because
     this is a map of a problem, not a tool for hunting people.
   ============================================================ */
TK.onReady(function () {
  'use strict';

  const form = document.getElementById('report-form');
  if (!form) return;

  const $ = id => document.getElementById(id);
  const citySel   = $('city');
  const sitHost   = $('situation-chips');
  const sev       = $('severity');
  const sevOut    = $('severity-out');
  const photoIn   = $('photo');
  const preview   = $('preview');
  const noteIn    = $('note');
  const consentIn = $('consent');
  const locBtn    = $('use-location');
  const locNote   = $('loc-note');
  const submitBtn = $('submit-btn');
  const successEl = $('success');
  const formCard  = $('form-card');

  let photoData = null;

  /* ---------- Populate ---------- */
  TK.CITIES.slice()
    .sort((a, b) => a.name.localeCompare(b.name))
    .forEach(c => citySel.appendChild(TK.el('option', { value: c.name, text: c.name })));
  citySel.appendChild(TK.el('option', { value: 'Somewhere else', text: 'Somewhere else in India' }));

  sitHost.innerHTML = TK.SITUATIONS.map((s, i) => `
    <label class="chip">
      <input type="radio" name="situation" value="${s.id}"${i === 0 ? ' checked' : ''}>
      <span>${s.emoji} ${s.label}</span>
    </label>`).join('');

  const paintSeverity = () => {
    const s = TK.SEVERITY[sev.value - 1];
    sevOut.innerHTML = `${'🔴'.repeat(+sev.value)}<br>
      <span style="font-size:1.15rem">${s.label}</span>
      <span style="display:block;font-family:var(--font-body);font-size:.85rem;
                   color:#B5A894;text-transform:none;letter-spacing:0">${s.note}</span>`;
  };
  sev.addEventListener('input', paintSeverity);
  paintSeverity();

  /* ---------- Location: snap to nearest city, keep nothing else ---------- */
  locBtn.addEventListener('click', () => {
    if (!navigator.geolocation) {
      locNote.textContent = 'Your browser will not share location. Pick a city from the list instead.';
      return;
    }
    locBtn.disabled = true;
    locNote.textContent = 'Locating…';
    navigator.geolocation.getCurrentPosition(
      pos => {
        // Raw coordinates live only inside this callback.
        const { city, km } = TK.nearestCity(pos.coords.latitude, pos.coords.longitude);
        citySel.value = city.name;
        locNote.textContent =
          `Snapped to ${city.name} (about ${Math.round(km)} km away). ` +
          `Only the city name is saved — your exact coordinates are discarded right now.`;
        locBtn.disabled = false;
      },
      () => {
        locNote.textContent = 'Could not get a location. No problem — choose your city manually.';
        locBtn.disabled = false;
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 300000 }
    );
  });

  /* ---------- Photo: downscale + re-encode (this is what kills the EXIF) ---------- */
  photoIn.addEventListener('change', () => {
    const file = photoIn.files && photoIn.files[0];
    if (!file) { photoData = null; preview.hidden = true; return; }
    if (!file.type.startsWith('image/')) {
      TK.toast('That is not an image file.', true);
      photoIn.value = ''; return;
    }

    const reader = new FileReader();
    reader.onload = e => {
      const img = new Image();
      img.onload = () => {
        const MAX = 700;                       // small enough to survive localStorage
        const scale = Math.min(1, MAX / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * scale);
        c.height = Math.round(img.height * scale);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        photoData = c.toDataURL('image/jpeg', 0.62);   // re-encoded => EXIF/GPS gone
        preview.src = photoData;
        preview.hidden = false;
      };
      img.onerror = () => TK.toast('Could not read that image.', true);
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });

  /* ---------- Submit ---------- */
  form.addEventListener('submit', async e => {
    e.preventDefault();

    if (!citySel.value) { TK.toast('Pick a city first.', true); citySel.focus(); return; }
    if (!consentIn.checked) {
      TK.toast('Please confirm the report shows a place, not a person.', true);
      consentIn.focus(); return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = 'Filing…';

    const situation = form.querySelector('input[name="situation"]:checked')?.value || 'wall';
    const row = await TK.addReport({
      city: citySel.value,
      situation,
      severity: +sev.value,
      note: (noteIn.value || '').trim().slice(0, 280),
      photo: photoData || null
    });

    const sitLabel = (TK.SITUATIONS.find(s => s.id === situation) || {}).label || 'Public place';
    const sevLabel = TK.SEVERITY[row.severity - 1].label;
    const all = await TK.getReports();
    const cityCount = all.filter(r => r.city === row.city).length;

    formCard.hidden = true;
    successEl.hidden = false;
    successEl.innerHTML = `
      <div class="card" style="text-align:center">
        <div class="eyebrow" style="color:var(--paan)">Report filed</div>
        <h2 style="color:var(--ink)">Ek aur daag,<br>record pe aa gaya.</h2>
        <p style="max-width:46ch;margin-inline:auto">
          Logged in <strong>${TK.esc(row.city)}</strong> — ${TK.esc(sitLabel)},
          rated <strong>${TK.esc(sevLabel)}</strong>.
          That makes <strong>${TK.fmt(cityCount)}</strong> report${cityCount === 1 ? '' : 's'}
          from ${TK.esc(row.city)} on this device.
        </p>
        <p style="font-size:.9rem;color:var(--muted)">
          ${TK.mode === 'api'
            ? 'Saved to the campaign server.'
            : 'Saved locally in your browser. Nothing was uploaded anywhere.'}
        </p>
        <div class="btn-row" style="justify-content:center;margin-top:1.4rem">
          <a class="btn btn--primary" href="wall.html">See the Wall of Stains</a>
          <button class="btn" type="button" id="again">Report another</button>
          <a class="btn btn--green" href="pledge.html">Take the pledge</a>
        </div>
      </div>`;
    successEl.scrollIntoView({ behavior: 'smooth', block: 'center' });

    document.getElementById('again').addEventListener('click', () => {
      form.reset();
      photoData = null;
      preview.hidden = true;
      locNote.textContent = '';
      paintSeverity();
      successEl.hidden = true;
      formCard.hidden = false;
      submitBtn.disabled = false;
      submitBtn.textContent = 'File the report';
      formCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });
});
