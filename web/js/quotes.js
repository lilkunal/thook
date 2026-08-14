/* ============================================================
   THOOK GYAAN — inspirational quotes, ruined on purpose.
   Data + shuffler + a canvas poster exporter so any quote can be
   downloaded as a shareable image.
   ============================================================ */
(function () {
  'use strict';

  /* cat: motivation | corporate | desi | dark | wisdom */
  const QUOTES = [
    { t: 'Aim high in life. Not on walls.', by: 'Every wall in India, collectively', cat: 'motivation' },
    { t: 'Be the change you wish to see in the world. Not the stain you wish to leave on it.', by: 'Definitely not Gandhi', cat: 'wisdom' },
    { t: '₹80,000 ka phone. ₹2 ki soch.', by: 'The man in the Mercedes, at a red light', cat: 'corporate' },
    { t: 'You can hold it in for a two-hour meeting with your boss. The street is asking for four seconds.', by: 'Basic arithmetic', cat: 'corporate' },
    { t: 'Success is 1% inspiration, 99% perspiration, and 0% expectoration.', by: 'Thomas Edison, edited for India', cat: 'motivation' },
    { t: 'Your mouth is not a water gun. Holi comes once a year.', by: 'Your neighbourhood, every other day', cat: 'desi' },
    { t: 'Great men leave footprints in the sands of time. You are leaving fingerprints in saliva.', by: 'History, disappointed', cat: 'wisdom' },
    { t: 'A spit takes two seconds. The wall carries it for twenty years. That is called a legacy — just the wrong kind.', by: 'Ancient Indian wisdom, allegedly', cat: 'wisdom' },
    { t: 'The lift you spat in this morning is the lift your daughter takes this evening.', by: 'Your building secretary', cat: 'dark' },
    { t: 'You went to IIT. You still could not locate a dustbin.', by: 'The dustbin, four feet away', cat: 'corporate' },
    { t: 'Thook is temporary. TB is not.', by: 'Twenty-five percent of the world’s cases', cat: 'dark' },
    { t: 'You would never spit in your own drawing room. India is just a bigger drawing room.', by: 'Not Chanakya', cat: 'desi' },
    { t: 'Behind every great nation is a wall that nobody has spat on.', by: 'Every country that beat us to it', cat: 'motivation' },
    { t: 'Real men do not mark territory. That is dogs. Dogs do that.', by: 'A dog, insulted by the comparison', cat: 'dark' },
    { t: 'Ferrari mein baith ke bhi, thook sadak pe hi girta hai.', by: 'Physics, and also society', cat: 'desi' },
    { t: 'Spitting is the only Indian tradition nobody is fighting to preserve.', by: 'Culture, filing for divorce', cat: 'desi' },
    { t: 'Swachh Bharat starts six inches from your nose.', by: 'The poster you just spat under', cat: 'motivation' },
    { t: 'Dream big. Spit nowhere.', by: 'The shortest self-help book ever written', cat: 'motivation' },
    { t: 'Wall pe paan, desh pe daag.', by: 'Nukkad philosophy', cat: 'desi' },
    { t: 'Your saliva is not a national resource. Please stop distributing it free of cost.', by: 'The Ministry of Enough', cat: 'wisdom' },
    { t: 'The Indian dream: walking down a footpath without watching where you step.', by: 'A pedestrian, still dreaming', cat: 'motivation' },
    { t: 'People who gave their lives for this land are not thrilled about what you are giving it.', by: 'History class, quietly', cat: 'dark' },
    { t: 'Chewing is a choice. Spitting is an offence. Go and read your own municipal bylaws.', by: 'A ₹1,000 challan in Delhi', cat: 'wisdom' },
    { t: 'You spent forty minutes getting ready and two seconds undoing the whole impression.', by: 'The person who saw you', cat: 'corporate' },
    { t: 'Nature calls. Your mouth does not have to pick up.', by: 'Nature, requesting privacy', cat: 'motivation' },
    { t: 'Every stain is a signature. Yours is illegible and contagious.', by: 'A graphologist, retiring', cat: 'dark' },
    { t: 'Look up. The future is up there. Not down where you just aimed.', by: 'Optimism, one last time', cat: 'motivation' },
    { t: 'Aap ka thook, aap ki zimmedari.', by: 'The only rule that matters', cat: 'desi' },
    { t: 'Somebody has to clean it. That somebody is a person, with a name, and a family, and no reason to deserve this.', by: 'The sanitation worker you never look at', cat: 'dark' },
    { t: 'We put a rover on the Moon and a stain on every staircase. Both are ours.', by: 'National inventory', cat: 'desi' },
    { t: 'The road is not your spittoon. It is somebody’s way home.', by: 'The road', cat: 'wisdom' },
    { t: 'Fresh paint survives, on average, six days.', by: 'Your Resident Welfare Association', cat: 'corporate' },
    { t: 'If you can queue for a temple, you can walk to a bin.', by: 'Faith, being reasonable', cat: 'desi' },
    { t: 'Champions swallow their pride. And on this one occasion, everything else too.', by: 'A coach with limited options', cat: 'motivation' },
    { t: 'Nobody has ever looked at a man spitting and thought: there goes a serious person.', by: 'Every witness ever', cat: 'corporate' },
    { t: 'A tissue costs fifty paise. A hospital bed does not.', by: 'The pharmacy, being blunt', cat: 'dark' },
    { t: 'You are not making a point. You are making a puddle.', by: 'Rhetoric, defeated', cat: 'wisdom' },
    { t: 'Bharat Mata ki jai. Bharat Mata ki sadak par nahi.', by: 'Patriotism, with terms and conditions', cat: 'desi' },
    { t: 'Two seconds of your convenience, then it belongs to everybody else forever.', by: 'The maths of public space', cat: 'wisdom' },
    { t: 'The wall did nothing to you.', by: 'The wall', cat: 'dark' }
  ];

  const CATS = [
    { id: 'all',        label: 'Sab kuch' },
    { id: 'motivation', label: 'Motivational' },
    { id: 'corporate',  label: 'Corporate gyaan' },
    { id: 'desi',       label: 'Full desi' },
    { id: 'dark',       label: 'Uncomfortably true' },
    { id: 'wisdom',     label: 'Fake philosophy' }
  ];

  window.TK_QUOTES = QUOTES;
  window.TK_QUOTE_CATS = CATS;

  /* ---------- Poster export ----------
     Draws the quote onto a 1080x1350 canvas (portrait, sized for Instagram)
     and hands it back as a blob URL for download. */
  window.TK_makePoster = function (quote, opts = {}) {
    const W = 1080, H = 1350;
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const g = c.getContext('2d');

    const INK = '#0E0D0B', PAPER = '#FFF8EC', SAFFRON = '#FF6B1A',
          GREEN = '#0E9F5A', PAAN = '#A61B2B', GOLD = '#FFC53D';

    /* Ground */
    g.fillStyle = opts.light ? PAPER : INK;
    g.fillRect(0, 0, W, H);

    /* Halftone field */
    g.fillStyle = opts.light ? 'rgba(166,27,43,.10)' : 'rgba(255,107,26,.11)';
    for (let y = 20; y < H; y += 30) {
      for (let x = 20; x < W; x += 30) {
        g.beginPath(); g.arc(x, y, 2.4, 0, Math.PI * 2); g.fill();
      }
    }

    /* Tiranga bar, top */
    const bar = 18, third = W / 3;
    g.fillStyle = SAFFRON; g.fillRect(0, 0, third, bar);
    g.fillStyle = opts.light ? INK : PAPER; g.fillRect(third, 0, third, bar);
    g.fillStyle = GREEN; g.fillRect(third * 2, 0, third, bar);

    /* Splats */
    g.fillStyle = PAAN; g.globalAlpha = 0.22;
    [[930, 210, 58], [1000, 140, 26], [905, 300, 18], [120, 1180, 66], [58, 1100, 24], [200, 1245, 20]]
      .forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); });
    g.globalAlpha = 1;

    /* Wordmark */
    g.fillStyle = SAFFRON;
    g.font = '700 34px Anton, Impact, "Arial Black", sans-serif';
    g.letterSpacing = '8px';
    g.fillText('THOOK GYAAN', 80, 130);

    /* Quote — wrapped, auto-fitted */
    const maxW = W - 160;
    let size = 84;
    let lines = [];
    const wrap = fs => {
      g.font = `400 ${fs}px Anton, Impact, "Arial Black", sans-serif`;
      const words = quote.t.split(' ');
      const out = [];
      let cur = '';
      words.forEach(w => {
        const test = cur ? cur + ' ' + w : w;
        if (g.measureText(test).width > maxW && cur) { out.push(cur); cur = w; }
        else cur = test;
      });
      if (cur) out.push(cur);
      return out;
    };
    do { lines = wrap(size); if (lines.length * size * 1.08 <= 720) break; size -= 4; }
    while (size > 34);

    g.fillStyle = opts.light ? INK : PAPER;
    g.font = `400 ${size}px Anton, Impact, "Arial Black", sans-serif`;
    g.letterSpacing = '0px';
    let y = 300 + (720 - lines.length * size * 1.08) / 2;
    lines.forEach(ln => { g.fillText(ln, 80, y); y += size * 1.08; });

    /* Attribution */
    g.fillStyle = GOLD;
    g.font = 'italic 600 34px Inter, "Segoe UI", Arial, sans-serif';
    g.fillText('— ' + quote.by, 80, Math.min(y + 56, H - 230));

    /* Footer rule + URL */
    g.strokeStyle = opts.light ? INK : '#2A2621';
    g.lineWidth = 4;
    g.beginPath(); g.moveTo(80, H - 170); g.lineTo(W - 80, H - 170); g.stroke();

    g.fillStyle = opts.light ? INK : PAPER;
    g.font = '400 46px Anton, Impact, "Arial Black", sans-serif';
    g.fillText('TH**K — TERI MKC', 80, H - 108);

    g.fillStyle = '#8A8078';
    g.font = '600 26px Inter, "Segoe UI", Arial, sans-serif';
    g.fillText('Thook Elimination Revolution of India · Mission: Keep it Clean', 80, H - 66);

    return c;
  };
})();
