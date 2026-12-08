/* ==========================================================================
   Suraksha — Awareness & support views: Community, Crime, Safety tips,
   Self-defence, Laws, Complaint guide, Domestic violence support, Gadgets
   ========================================================================== */
(function () {
  'use strict';
  const Views = (window.Views = window.Views || {});
  const C = window.Content;

  const pageHead = (title, sub, extra) =>
    '<div class="page-head"><div><h1>' + title + '</h1>' + (sub ? '<p class="muted">' + sub + '</p>' : '') + '</div>' + (extra || '') + '</div>';

  const accordion = (items, open) => items.map((it, i) =>
    '<details class="acc"' + (open && i === 0 ? ' open' : '') + '><summary>' + it.head + icon('chevron', 'chev') + '</summary><div class="acc-body">' + it.body + '</div></details>').join('');

  /* ======================================================================
     COMMUNITY STORIES
     ====================================================================== */
  const Stories = {
    async list() {
      let server = [];
      if (Api.online) {
        try { server = (await Api.req('GET', 'stories')).stories || []; } catch (e) { /* fall back */ }
      }
      const local = Api.online ? [] : Store.get('stories', []).filter((s) => !s.hidden);
      const hiddenLocally = Store.get('reportedStories', []);
      return server.concat(local, C.sampleStories)
        .filter((s) => !hiddenLocally.includes(s.id))
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    },
    async create(story) {
      if (Api.online) return (await Api.req('POST', 'stories', story)).story;
      const s = Object.assign({ id: uid(), supports: 0, reports: 0, createdAt: new Date().toISOString(), local: true }, story);
      const list = Store.get('stories', []);
      list.unshift(s);
      Store.set('stories', list);
      return s;
    },
    async support(id) {
      const mine = Store.get('supportedStories', []);
      if (mine.includes(id)) return false;
      mine.push(id);
      Store.set('supportedStories', mine);
      if (id.startsWith('sample-')) return true;
      if (Api.online) { try { await Api.req('POST', 'stories/' + encodeURIComponent(id) + '/support'); } catch (e) { /* ignore */ } }
      else {
        const list = Store.get('stories', []);
        const s = list.find((x) => x.id === id);
        if (s) { s.supports = (s.supports || 0) + 1; Store.set('stories', list); }
      }
      return true;
    },
    async report(id, reason) {
      const hidden = Store.get('reportedStories', []);
      if (!hidden.includes(id)) { hidden.push(id); Store.set('reportedStories', hidden); }
      if (Api.online && !id.startsWith('sample-')) {
        try { await Api.req('POST', 'stories/' + encodeURIComponent(id) + '/report', { reason }); } catch (e) { /* ignore */ }
      }
    }
  };

  Views.community = {
    title: 'Community Stories',
    render() {
      return pageHead('Community stories', 'Real experiences shared by women to help others recognise unsafe situations and find the courage to act. Post anonymously if you prefer.',
          '<button class="btn primary" data-write>' + icon('edit') + 'Share your story</button>') +
        '<div class="filters" role="tablist">' + ['All'].concat(C.storyCategories).map((c, i) =>
          '<button class="chip' + (i === 0 ? ' active' : '') + '" data-cat="' + esc(c) + '">' + esc(c) + '</button>').join('') + '</div>' +
        '<div class="grid side-r">' +
          '<div class="stories" data-stories><div class="empty">' + icon('message') + '<p>Loading stories…</p></div></div>' +
          '<aside class="stack gap">' +
            '<div class="card"><h2>' + icon('shield') + 'Community guidelines</h2><ul class="bullets small">' +
              '<li>Be kind and supportive. Victim-blaming is not allowed.</li>' +
              '<li>Don\'t post full names, phone numbers or addresses — yours or anyone else\'s.</li>' +
              '<li>Share what happened and what helped, so others can learn.</li>' +
              '<li>Report posts that are harmful, abusive or reveal personal data. Posts with repeated reports are hidden for review.</li></ul></div>' +
            '<div class="card"><h2>' + icon('heart') + 'Need to talk?</h2><p class="muted small">If sharing brings up difficult feelings, free and confidential support is available.</p>' +
              '<div class="stack gap-s"><a class="btn ghost sm" href="tel:181">' + icon('phone') + 'Women Helpline 181</a><a class="btn ghost sm" href="tel:14416">' + icon('phone') + 'Tele-MANAS 14416</a></div></div>' +
          '</aside>' +
        '</div>';
    },
    mount(root) {
      let all = [];
      let cat = 'All';
      const box = root.querySelector('[data-stories]');
      const supported = () => Store.get('supportedStories', []);

      const draw = () => {
        const items = all.filter((s) => cat === 'All' || s.category === cat);
        if (!items.length) { box.innerHTML = '<div class="empty">' + icon('message') + '<p>No stories in this category yet. Be the first to share.</p></div>'; return; }
        const mine = supported();
        box.innerHTML = items.map((s) =>
          '<article class="story card">' +
            '<div class="row between wrap gap-s"><span class="badge cat">' + esc(s.category) + '</span><span class="muted small">' + esc(s.author || 'Anonymous') + ' · ' + fmt.date(s.createdAt) + (s.sample ? ' · <em>sample</em>' : '') + '</span></div>' +
            '<h3>' + esc(s.title) + '</h3>' +
            '<p class="story-body">' + esc(s.body).replace(/\n/g, '<br>') + '</p>' +
            '<div class="row between wrap gap-s story-foot">' +
              '<button class="btn sm ' + (mine.includes(s.id) ? 'supported' : 'ghost') + '" data-support="' + esc(s.id) + '">' + icon('heart') + 'I stand with you · ' + (Number(s.supports || 0) + (mine.includes(s.id) && s.sample ? 1 : 0)) + '</button>' +
              '<button class="btn sm ghost muted-btn" data-report="' + esc(s.id) + '">' + icon('flag') + 'Report</button>' +
            '</div></article>').join('');
        box.querySelectorAll('[data-support]').forEach((b) => b.addEventListener('click', async () => {
          if (await Stories.support(b.dataset.support)) {
            const s = all.find((x) => x.id === b.dataset.support);
            if (s && !s.sample) s.supports = (s.supports || 0) + 1;
            draw();
          }
        }));
        box.querySelectorAll('[data-report]').forEach((b) => b.addEventListener('click', () => reportFlow(b.dataset.report)));
      };

      const load = async () => { all = await Stories.list(); draw(); };

      function reportFlow(id) {
        const reasons = ['Reveals personal information', 'Abusive or hateful', 'Victim-blaming', 'Spam or false', 'Other'];
        Modal.open('<h2>Report this story</h2><p class="muted small">It will be hidden for you immediately and sent for review.</p>' +
          '<form class="form" data-rf>' + reasons.map((r, i) => '<label class="check"><input type="radio" name="reason" value="' + esc(r) + '"' + (i === 0 ? ' checked' : '') + '> ' + esc(r) + '</label>').join('') +
          '<div class="row gap end"><button type="button" class="btn ghost" data-close>Cancel</button><button class="btn danger">' + icon('flag') + 'Report</button></div></form>',
        (d) => {
          d.querySelector('[data-rf]').addEventListener('submit', async (e) => {
            e.preventDefault();
            await Stories.report(id, new FormData(e.target).get('reason'));
            Modal.close(); toast('Thank you — the story has been reported.', 'ok');
            all = all.filter((s) => s.id !== id); draw();
          });
        });
      }

      function writeFlow() {
        if (Auth.available && !Auth.user) {
          Modal.open('<div class="center"><div class="promo-ic big">' + icon('message') + '</div><h2 class="center">Sign in to share your story</h2>' +
            '<p class="muted">An account helps keep the community safe from spam and abuse. You can still post <strong>anonymously</strong> — your name is never shown unless you choose.</p></div>' +
            '<div class="stack gap"><a class="btn primary block" href="#/signup?next=community" data-close>' + icon('sparkle') + 'Create a free account</a>' +
            '<a class="btn ghost block" href="#/login?next=community" data-close>' + icon('login') + 'I already have an account</a></div>');
          return;
        }
        Modal.open('<div class="row between"><h2>Share your story</h2><button class="icon-btn" data-close aria-label="Close">' + icon('x') + '</button></div>' +
          '<p class="muted small">Your story can help another woman recognise danger or find the courage to speak up. ' + (Api.online ? 'Stories are visible to everyone using this platform.' : 'Offline mode: your story is saved on this device only.') + '</p>' +
          '<form class="form" data-sf novalidate>' +
            '<div class="field"><label for="st-title">Title</label><input id="st-title" name="title" maxlength="120" required placeholder="A short headline"></div>' +
            '<div class="field"><label for="st-cat">Category</label><select id="st-cat" name="category">' + C.storyCategories.map((c) => '<option>' + esc(c) + '</option>').join('') + '</select></div>' +
            '<div class="field"><label for="st-body">Your experience</label><textarea id="st-body" name="body" rows="7" maxlength="5000" required placeholder="What happened, how you responded, and what you\'d want other women to know."></textarea><span class="hint" data-count>0 / 5000</span></div>' +
            '<label class="check"><input type="checkbox" name="anon" checked data-anon> Post anonymously</label>' +
            '<div class="field" data-pseudo hidden><label for="st-name">Display name (a pseudonym is fine)</label><input id="st-name" name="author" maxlength="40" placeholder="e.g. Sunflower22"></div>' +
            '<p class="form-err" aria-live="polite"></p>' +
            '<div class="row gap end"><button type="button" class="btn ghost" data-close>Cancel</button><button class="btn primary" type="submit">' + icon('send') + 'Publish</button></div>' +
          '</form>',
        (d) => {
          const f = d.querySelector('[data-sf]');
          const ta = f.querySelector('textarea');
          ta.addEventListener('input', () => { f.querySelector('[data-count]').textContent = ta.value.length + ' / 5000'; });
          f.querySelector('[data-anon]').addEventListener('change', (e) => { f.querySelector('[data-pseudo]').hidden = e.target.checked; });
          f.addEventListener('submit', async (e) => {
            e.preventDefault();
            const fd = new FormData(f);
            const title = String(fd.get('title') || '').trim();
            const body = String(fd.get('body') || '').trim();
            const err = f.querySelector('.form-err');
            if (title.length < 3) { err.textContent = 'Please add a title (at least 3 characters).'; return; }
            if (body.length < 20) { err.textContent = 'Please write a little more (at least 20 characters).'; return; }
            const author = fd.get('anon') ? 'Anonymous' : (String(fd.get('author') || '').trim() || 'Anonymous');
            const btn = f.querySelector('[type=submit]'); btn.disabled = true;
            try {
              await Stories.create({ title, body, category: fd.get('category'), author });
              Modal.close(); toast('Thank you for sharing your story.', 'ok'); load();
            } catch (ex) { err.textContent = ex.message; btn.disabled = false; }
          });
        });
      }

      root.querySelector('[data-write]').addEventListener('click', writeFlow);
      root.querySelectorAll('[data-cat]').forEach((b) => b.addEventListener('click', () => {
        root.querySelectorAll('[data-cat]').forEach((x) => x.classList.toggle('active', x === b));
        cat = b.dataset.cat; draw();
      }));
      load();
    }
  };

  /* ======================================================================
     CRIME-RATE VISUALISATION
     ====================================================================== */
  Views.crime = {
    title: 'Crime Awareness',
    render() {
      const d = C.crime;
      const change = ((d.national.cases - d.national.prevCases) / d.national.prevCases * 100).toFixed(1);
      const states = d.states.slice().sort((a, b) => a.name.localeCompare(b.name));
      return pageHead('Crime-rate awareness', 'Reported crimes against women across Indian states — to help you plan travel and stay alert. Higher reported numbers can also reflect better reporting, so use this as awareness, not as a verdict on any place.') +
        '<section class="tiles">' +
          stat(fmt.num(d.national.cases), 'Cases reported in ' + d.year, 'rose', 'file') +
          stat(d.national.rate, 'Cases per lakh women (national)', 'violet', 'chart') +
          stat('+' + change + '%', 'Change from ' + (d.year - 1), 'amber', 'refresh') +
          stat('≈' + Math.round(d.national.cases / 8760), 'Cases registered every hour', 'teal', 'clock') +
        '</section>' +
        '<div class="card mt"><div class="row between wrap gap"><h2>' + icon('chart') + 'State-wise comparison</h2>' +
          '<div class="seg" role="group" aria-label="Metric"><button class="active" data-metric="rate">Rate per lakh women</button><button data-metric="cases">Total cases</button></div></div>' +
          '<p class="muted small">Bars in <span class="key key-hi"></span> are above the national average rate (' + d.national.rate + '); <span class="key key-lo"></span> are at or below it.</p>' +
          '<div class="chart-box tall"><canvas id="ch-states" aria-label="Bar chart of crimes against women by state"></canvas></div></div>' +
        '<div class="grid two mt">' +
          '<div class="card"><h2>' + icon('pin') + 'Geographical view</h2><p class="muted small">Circle size and colour reflect the crime rate. Tap a circle for details.</p><div class="map" id="crime-map"></div></div>' +
          '<div class="card"><h2>' + icon('chart') + 'What kinds of crimes?</h2><p class="muted small">Share of all crimes against women, India ' + d.year + '.</p><div class="chart-box"><canvas id="ch-cats" aria-label="Doughnut chart of crime categories"></canvas></div></div>' +
        '</div>' +
        '<div class="grid two mt">' +
          '<div class="card"><h2>' + icon('chart') + 'National trend</h2><div class="chart-box"><canvas id="ch-trend" aria-label="Line chart of national cases by year"></canvas></div></div>' +
          '<div class="card"><h2>' + icon('scale') + 'Compare two states</h2><div class="row gap wrap">' +
            '<select data-cmp="a" aria-label="First state">' + states.map((s, i) => '<option' + (s.name.startsWith('Karnataka') ? ' selected' : '') + '>' + esc(s.name) + '</option>').join('') + '</select>' +
            '<span class="muted">vs</span>' +
            '<select data-cmp="b" aria-label="Second state">' + states.map((s) => '<option' + (s.name.startsWith('Maharashtra') ? ' selected' : '') + '>' + esc(s.name) + '</option>').join('') + '</select></div>' +
            '<div class="compare" data-compare></div></div>' +
        '</div>' +
        '<div class="card mt"><h2>' + icon('file') + 'Data table</h2><div class="table-wrap"><table><thead><tr><th>State / UT</th><th class="num">Cases (' + d.year + ')</th><th class="num">Rate per lakh women</th><th>vs national avg</th></tr></thead><tbody>' +
          d.states.slice().sort((a, b) => b.rate - a.rate).map((s) => '<tr><td>' + esc(s.name) + '</td><td class="num">' + fmt.num(s.cases) + '</td><td class="num">' + s.rate.toFixed(1) + '</td><td>' + level(s.rate) + '</td></tr>').join('') +
          '</tbody></table></div>' +
          '<p class="source">' + icon('info', 'sm') + 'Source: ' + esc(d.source) + ' (<a href="' + d.sourceUrl + '" target="_blank" rel="noopener">ncrb.gov.in</a>). Selected states shown. Figures should be verified against the official NCRB tables before being cited.</p></div>';

      function stat(k, l, tone, ic) { return '<div class="tile"><div class="tile-ic ' + tone + '">' + icon(ic) + '</div><div><span class="tile-k">' + k + '</span><span class="tile-l">' + l + '</span></div></div>'; }
    },
    mount(root) {
      const d = C.crime;
      const charts = [];
      let map = null;
      const css = getComputedStyle(document.documentElement);
      const col = (v) => css.getPropertyValue(v).trim();
      const hi = col('--rose') || '#e11d48', lo = col('--violet-soft') || '#a78bfa', text = col('--muted') || '#666', grid = col('--line') || '#ddd';

      renderCompare();
      root.querySelectorAll('[data-cmp]').forEach((s) => s.addEventListener('change', renderCompare));

      if (typeof window.Chart === 'undefined') {
        root.querySelectorAll('.chart-box').forEach((b) => { b.innerHTML = '<div class="map-fallback">' + icon('chart') + '<span>Charts need an internet connection. See the data table below.</span></div>'; });
      } else {
        Chart.defaults.font.family = getComputedStyle(document.body).fontFamily;
        Chart.defaults.color = text;
        Chart.defaults.borderColor = grid;
        const sorted = (metric) => d.states.slice().sort((a, b) => b[metric] - a[metric]);
        let metric = 'rate';
        const barData = () => {
          const s = sorted(metric);
          return {
            labels: s.map((x) => x.name),
            datasets: [{
              label: metric === 'rate' ? 'Cases per lakh women' : 'Total cases',
              data: s.map((x) => x[metric]),
              backgroundColor: s.map((x) => (x.rate > d.national.rate ? hi : lo)),
              borderRadius: 4, barThickness: 'flex', maxBarThickness: 22
            }]
          };
        };
        const bar = new Chart(root.querySelector('#ch-states'), {
          type: 'bar', data: barData(),
          options: {
            indexAxis: 'y', responsive: true, maintainAspectRatio: false,
            plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c) => ' ' + fmt.num(c.raw) + (metric === 'rate' ? ' per lakh women' : ' cases') } } },
            scales: { x: { grid: { color: grid } }, y: { grid: { display: false } } }
          }
        });
        charts.push(bar);
        root.querySelectorAll('[data-metric]').forEach((b) => b.addEventListener('click', () => {
          root.querySelectorAll('[data-metric]').forEach((x) => x.classList.toggle('active', x === b));
          metric = b.dataset.metric; bar.data = barData(); bar.update();
        }));

        charts.push(new Chart(root.querySelector('#ch-cats'), {
          type: 'doughnut',
          data: { labels: d.categories.map((c) => c.name), datasets: [{ data: d.categories.map((c) => c.share), backgroundColor: [hi, col('--violet'), col('--amber'), col('--teal'), col('--gray')], borderWidth: 2, borderColor: col('--surface') }] },
          options: { responsive: true, maintainAspectRatio: false, cutout: '62%', plugins: { legend: { position: 'bottom', labels: { boxWidth: 12, padding: 12 } }, tooltip: { callbacks: { label: (c) => ' ' + c.label + ': ' + c.raw + '%' } } } }
        }));

        charts.push(new Chart(root.querySelector('#ch-trend'), {
          type: 'line',
          data: { labels: d.trend.map((t) => t.year), datasets: [{ label: 'Cases', data: d.trend.map((t) => t.cases), borderColor: col('--violet'), backgroundColor: col('--violet-bg'), fill: true, tension: 0.3, pointRadius: 4 }] },
          options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c) => ' ' + fmt.num(c.raw) + ' cases' } } }, scales: { y: { ticks: { callback: (v) => (v / 1000) + 'k' } }, x: { grid: { display: false } } } }
        }));
      }

      const mapEl = root.querySelector('#crime-map');
      if (MapUtil.available()) {
        map = L.map(mapEl, { scrollWheelZoom: false }).setView([22.5, 80], 4);
        MapUtil.tiles(map);
        const max = Math.max.apply(null, d.states.map((s) => s.rate));
        d.states.forEach((s) => {
          const above = s.rate > d.national.rate;
          L.circleMarker([s.lat, s.lng], {
            radius: 6 + (s.rate / max) * 18, color: above ? hi : col('--violet'), weight: 1.5,
            fillColor: above ? hi : lo, fillOpacity: 0.55
          }).addTo(map).bindPopup('<strong>' + esc(s.name) + '</strong><br>' + s.rate.toFixed(1) + ' per lakh women<br>' + fmt.num(s.cases) + ' cases (' + d.year + ')');
        });
        setTimeout(() => map.invalidateSize(), 80);
      } else {
        mapEl.innerHTML = '<div class="map-fallback">' + icon('pin') + '<span>Map needs an internet connection.</span></div>';
      }

      function renderCompare() {
        const a = d.states.find((s) => s.name === root.querySelector('[data-cmp=a]').value);
        const b = d.states.find((s) => s.name === root.querySelector('[data-cmp=b]').value);
        const max = Math.max(a.rate, b.rate, d.national.rate);
        const row = (s) => '<div class="cmp-item"><div class="row between"><strong>' + esc(s.name) + '</strong><span>' + s.rate.toFixed(1) + '</span></div>' +
          '<div class="bar"><span style="width:' + (s.rate / max * 100).toFixed(1) + '%" class="' + (s.rate > d.national.rate ? 'hi' : 'lo') + '"></span></div>' +
          '<span class="muted small">' + fmt.num(s.cases) + ' cases · ' + level(s.rate) + '</span></div>';
        root.querySelector('[data-compare]').innerHTML = row(a) + row(b) +
          '<div class="cmp-item"><div class="row between"><span class="muted">National average</span><span>' + d.national.rate + '</span></div><div class="bar"><span style="width:' + (d.national.rate / max * 100).toFixed(1) + '%" class="avg"></span></div></div>';
      }

      return () => { charts.forEach((c) => c.destroy()); if (map) map.remove(); };
    }
  };
  function level(rate) {
    const n = C.crime.national.rate;
    if (rate > n * 1.5) return '<span class="badge warn">Much higher</span>';
    if (rate > n) return '<span class="badge amber">Higher</span>';
    return '<span class="badge ok">Lower / similar</span>';
  }

  /* ======================================================================
     SAFETY TIPS & READINESS
     ====================================================================== */
  Views.safety = {
    title: 'Safety Tips',
    render() {
      const t = C.safetyTips;
      return pageHead('Personal safety & prevention', 'Practical habits that reduce risk before anything happens — and connect you to help if it does.') +
        '<div class="card" data-readiness><h2>' + icon('check') + 'Your safety readiness</h2><p class="muted small">Complete these steps so you\'re prepared in an emergency.</p><ul class="checklist" data-checklist><li class="muted">Checking…</li></ul></div>' +
        '<div class="filters mt" role="tablist">' + t.map((x, i) => '<button class="chip' + (i === 0 ? ' active' : '') + '" data-tip="' + x.id + '">' + esc(x.title) + '</button>').join('') + '</div>' +
        '<div class="card" data-tips></div>' +
        '<div class="grid two mt">' +
          '<div class="card"><h2>' + icon('eye') + 'Warning signs to notice</h2><ul class="bullets">' + C.selfDefence.warningSigns.map((s) => '<li>' + esc(s) + '</li>').join('') + '</ul></div>' +
          '<div class="card"><h2>' + icon('alert') + 'Know the emergency procedure</h2><ol class="steps">' +
            '<li>Move toward people and light; make noise.</li><li>Press <a href="#/sos">SOS</a> (or hold the volume key / <kbd>S</kbd>).</li>' +
            '<li>Call <a href="tel:112">112</a> if you can speak safely.</li><li>Keep your phone on you so your location keeps updating.</li>' +
            '<li>Afterwards, see the <a href="#/complaint">complaint guide</a>.</li></ol></div>' +
        '</div>';
    },
    mount(root) {
      const box = root.querySelector('[data-tips]');
      const show = (id) => {
        const t = C.safetyTips.find((x) => x.id === id);
        box.innerHTML = '<h2>' + icon('shield') + esc(t.title) + '</h2><ul class="tips">' + t.tips.map((x) => '<li>' + icon('check') + '<span>' + esc(x) + '</span></li>').join('') + '</ul>';
      };
      show(C.safetyTips[0].id);
      root.querySelectorAll('[data-tip]').forEach((b) => b.addEventListener('click', () => {
        root.querySelectorAll('[data-tip]').forEach((x) => x.classList.toggle('active', x === b)); show(b.dataset.tip);
      }));

      const drawChecklist = async () => {
        const r = await Views.readinessState();
        const ul = root.querySelector('[data-checklist]');
        if (!ul) return;
        ul.innerHTML = C.readiness.map((it) => {
          const done = r.state[it.id];
          const ctl = it.manual
            ? '<input type="checkbox" data-man="' + it.id + '"' + (done ? ' checked' : '') + ' aria-label="' + esc(it.label) + '">'
            : '<span class="ck ' + (done ? 'on' : '') + '">' + (done ? icon('check') : '') + '</span>';
          return '<li class="' + (done ? 'done' : '') + '"><label>' + ctl + '<span>' + esc(it.label) + '</span></label>' + (it.route && !done ? '<a class="small" href="' + it.route + '">Go ' + icon('chevron', 'sm') + '</a>' : '') + '</li>';
        }).join('') + '<li class="progress-row"><div class="bar"><span style="width:' + r.pct + '%"></span></div><span class="small">' + r.done + '/' + r.total + '</span></li>';
        ul.querySelectorAll('[data-man]').forEach((cb) => cb.addEventListener('change', () => {
          const m = Store.get('readiness', {}); m[cb.dataset.man] = cb.checked; Store.set('readiness', m); drawChecklist();
        }));
      };
      drawChecklist();
    }
  };

  /* ======================================================================
     SELF-DEFENCE
     ====================================================================== */
  Views['self-defence'] = {
    title: 'Self-Defence',
    render() {
      const sd = C.selfDefence;
      return pageHead('Self-defence awareness', 'Simple, practical techniques focused on one goal: creating a chance to escape. Confidence and awareness come first — confrontation is the last resort.') +
        '<div class="principles">' + sd.principles.map((p, i) => '<div class="principle"><span class="p-n">' + (i + 1) + '</span><h3>' + esc(p.title) + '</h3><p>' + esc(p.text) + '</p></div>').join('') + '</div>' +
        '<div class="section-head mt-l"><h2>Basic techniques</h2><p class="muted">Tap a technique to see the steps.</p></div>' +
        '<div class="acc-group">' + accordion(sd.techniques.map((t) => ({
          head: '<span class="acc-title">' + esc(t.name) + '</span><span class="muted small acc-sub">' + esc(t.when) + '</span>',
          body: '<p><strong>Target:</strong> ' + esc(t.target) + '</p><ol class="steps">' + t.steps.map((s) => '<li>' + esc(s) + '</li>').join('') + '</ol>'
        })), true) + '</div>' +
        '<div class="grid two mt">' +
          '<div class="card"><h2>' + icon('nav') + 'Escape & avoidance</h2><ul class="bullets">' + sd.escape.map((s) => '<li>' + esc(s) + '</li>').join('') + '</ul></div>' +
          '<div class="card"><h2>' + icon('eye') + 'Recognising danger</h2><ul class="bullets">' + sd.warningSigns.map((s) => '<li>' + esc(s) + '</li>').join('') + '</ul></div>' +
        '</div>' +
        '<div class="note mt">' + icon('info') + '<div>' + esc(sd.disclaimer) + '</div></div>';
    }
  };

  /* ======================================================================
     LAWS
     ====================================================================== */
  Views.laws = {
    title: 'Women\'s Safety Laws',
    render() {
      const tags = ['All'].concat(Array.from(new Set(C.laws.flatMap((l) => l.tags))));
      return pageHead('Women\'s safety laws in India', 'Your legal protections, explained in plain language. Since 1 July 2024, the Bharatiya Nyaya Sanhita (BNS) and BNSS have replaced the IPC and CrPC.') +
        '<div class="row gap wrap mb"><div class="search">' + icon('search') + '<input type="search" placeholder="Search laws, e.g. stalking, dowry, workplace" data-q aria-label="Search laws"></div></div>' +
        '<div class="filters">' + tags.map((t, i) => '<button class="chip' + (i === 0 ? ' active' : '') + '" data-tag="' + esc(t) + '">' + esc(t) + '</button>').join('') + '</div>' +
        '<div class="laws" data-laws></div>' +
        '<div class="card mt"><h2>' + icon('refresh') + 'Old IPC → new BNS sections</h2><p class="muted small">Older documents and articles still use IPC numbers. Offences committed before 1 July 2024 continue under the IPC.</p>' +
          '<div class="table-wrap"><table><thead><tr><th>Offence</th><th>IPC section</th><th>BNS section</th></tr></thead><tbody>' +
          C.ipcToBns.map((r) => '<tr><td>' + esc(r[0]) + '</td><td>' + r[1] + '</td><td><strong>' + r[2] + '</strong></td></tr>').join('') + '</tbody></table></div></div>' +
        '<div class="note mt">' + icon('info') + '<div>This is general legal awareness, not legal advice. For your situation, contact free legal aid on <a href="tel:15100">15100</a> or a lawyer. Official texts: <a href="https://www.indiacode.nic.in" target="_blank" rel="noopener">indiacode.nic.in</a>.</div></div>';
    },
    mount(root) {
      let tag = 'All', q = '';
      const box = root.querySelector('[data-laws]');
      const draw = () => {
        const ql = q.toLowerCase();
        const items = C.laws.filter((l) => (tag === 'All' || l.tags.includes(tag)) &&
          (!ql || (l.name + ' ' + l.summary + ' ' + l.points.join(' ') + ' ' + l.applies).toLowerCase().includes(ql)));
        box.innerHTML = items.length ? items.map((l) =>
          '<article class="card law"><div class="row between wrap gap-s"><span class="badge cat">' + esc(l.short) + '</span><span class="tags">' + l.tags.map((t) => '<span>' + esc(t) + '</span>').join('') + '</span></div>' +
          '<h3>' + esc(l.name) + '</h3><p>' + esc(l.summary) + '</p>' +
          '<details class="acc inline"><summary>Key provisions' + icon('chevron', 'chev') + '</summary><ul class="bullets">' + l.points.map((p) => '<li>' + esc(p) + '</li>').join('') + '</ul></details>' +
          '<p class="applies">' + icon('info', 'sm') + '<span><strong>When it applies:</strong> ' + esc(l.applies) + '</span></p></article>').join('')
          : '<div class="empty">' + icon('search') + '<p>No laws match your search.</p></div>';
      };
      draw();
      root.querySelector('[data-q]').addEventListener('input', (e) => { q = e.target.value; draw(); });
      root.querySelectorAll('[data-tag]').forEach((b) => b.addEventListener('click', () => {
        root.querySelectorAll('[data-tag]').forEach((x) => x.classList.toggle('active', x === b)); tag = b.dataset.tag; draw();
      }));
    }
  };

  /* ======================================================================
     COMPLAINT GUIDANCE + INCIDENT JOURNAL
     ====================================================================== */
  Views.complaint = {
    title: 'Complaint Guide',
    render() {
      return pageHead('How to report an incident', 'A step-by-step guide to filing a police complaint and other official channels — so you don\'t have to search through many sources.') +
        '<ol class="process">' + C.complaintSteps.map((s, i) => '<li><span class="p-n">' + (i + 1) + '</span><div><h3>' + esc(s.title) + '</h3><p>' + esc(s.text) + '</p></div></li>').join('') + '</ol>' +
        '<div class="grid three mt">' +
          '<div class="card highlight"><h2>' + icon('file') + 'What is an FIR?</h2><p>A <strong>First Information Report</strong> is the written document police prepare when they receive information about a cognizable offence (serious crimes like assault, stalking, rape). It starts the investigation.</p><p class="muted small">You are entitled to a free copy. For non-cognizable offences police record a complaint and may need a Magistrate\'s order to investigate.</p></div>' +
          '<div class="card highlight"><h2>' + icon('pin') + 'Zero FIR</h2><p>You can file an FIR at <strong>any police station</strong>, regardless of where the crime happened. The station must register it and transfer it to the right jurisdiction (BNSS Sec. 173).</p><p class="muted small">This prevents delays — you never have to be sent away because it\'s "not our area".</p></div>' +
          '<div class="card highlight"><h2>' + icon('send') + 'e-FIR & online</h2><p>Many states let you file an e-FIR or online complaint on the state police website. Under BNSS an e-FIR must be signed within 3 days.</p><p class="muted small">Cyber crimes: <a href="https://cybercrime.gov.in" target="_blank" rel="noopener">cybercrime.gov.in</a> or call 1930.</p></div>' +
        '</div>' +
        '<div class="grid two mt">' +
          '<div class="card"><h2>' + icon('check') + 'Information you\'ll need</h2><ul class="tips">' + C.complaintInfoNeeded.map((x) => '<li>' + icon('check') + '<span>' + esc(x) + '</span></li>').join('') + '</ul></div>' +
          '<div class="card"><h2>' + icon('alert') + 'If police refuse to register</h2><ul class="bullets">' +
            '<li>Ask politely but firmly; mention Zero FIR and BNSS Sec. 173.</li>' +
            '<li>Send the complaint in writing (or by post/email) to the Superintendent of Police / DCP.</li>' +
            '<li>Approach the Judicial Magistrate, who can order registration and investigation.</li>' +
            '<li>Contact the National or State Commission for Women.</li>' +
            '<li>Refusing to record information about certain offences against women is itself punishable for public servants.</li></ul></div>' +
        '</div>' +
        '<div class="section-head mt-l"><h2>Other official channels</h2></div>' +
        '<div class="grid two">' + C.complaintChannels.map((c) => '<div class="card"><h3>' + esc(c.title) + '</h3><p class="muted">' + esc(c.text) + '</p>' +
          (c.link ? '<a class="btn ghost sm" href="' + c.link + '" target="_blank" rel="noopener">Open portal ' + icon('external', 'sm') + '</a>' : '<a class="btn ghost sm" href="' + c.route + '">Learn more ' + icon('chevron', 'sm') + '</a>') + '</div>').join('') + '</div>' +

        '<div class="card mt" id="journal"><div class="row between wrap gap"><div><h2>' + icon('edit') + 'Incident journal</h2><p class="muted small">Write things down while they\'re fresh — it makes your complaint stronger. Saved only on this device; export to take it to the police or a lawyer.</p></div>' +
          '<button class="btn ghost sm" data-export>' + icon('download') + 'Export all</button></div>' +
          '<form class="form grid two-f" data-inc novalidate>' +
            '<div class="field"><label for="in-date">Date & time</label><input type="datetime-local" id="in-date" name="when" required></div>' +
            '<div class="field"><label for="in-place">Place</label><input id="in-place" name="place" maxlength="200" placeholder="Street, area, landmark, vehicle no."></div>' +
            '<div class="field span"><label for="in-what">What happened</label><textarea id="in-what" name="what" rows="4" maxlength="4000" required placeholder="Describe events in order. Include exact words said, if you remember."></textarea></div>' +
            '<div class="field"><label for="in-who">Person(s) involved</label><input id="in-who" name="who" maxlength="300" placeholder="Name or description, clothing, vehicle"></div>' +
            '<div class="field"><label for="in-wit">Witnesses</label><input id="in-wit" name="witnesses" maxlength="300" placeholder="Names / contacts"></div>' +
            '<div class="field span"><label for="in-ev">Evidence</label><input id="in-ev" name="evidence" maxlength="400" placeholder="Screenshots, photos, medical reports, CCTV location"></div>' +
            '<p class="form-err span" aria-live="polite"></p>' +
            '<div class="span row end"><button class="btn primary">' + icon('plus') + 'Save entry</button></div>' +
          '</form><div data-entries></div></div>' +
        '<h2 class="mt-l">Helplines</h2>' + Views.helplineStrip();
    },
    mount(root) {
      const form = root.querySelector('[data-inc]');
      const now = new Date(); now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
      form.when.value = now.toISOString().slice(0, 16);
      const list = () => Store.get('incidents', []);
      const draw = () => {
        const items = list();
        root.querySelector('[data-entries]').innerHTML = items.length
          ? '<ul class="entries">' + items.map((x) => '<li><div class="row between wrap"><strong>' + esc(fmt.dateTime(x.when)) + '</strong><button class="icon-btn danger" data-del="' + x.id + '" aria-label="Delete entry">' + icon('trash') + '</button></div>' +
              (x.place ? '<p class="small muted">' + icon('pin', 'sm') + esc(x.place) + '</p>' : '') + '<p>' + esc(x.what).replace(/\n/g, '<br>') + '</p>' +
              (x.who ? '<p class="small"><strong>Involved:</strong> ' + esc(x.who) + '</p>' : '') + (x.witnesses ? '<p class="small"><strong>Witnesses:</strong> ' + esc(x.witnesses) + '</p>' : '') + (x.evidence ? '<p class="small"><strong>Evidence:</strong> ' + esc(x.evidence) + '</p>' : '') + '</li>').join('') + '</ul>'
          : '<p class="muted small mt">No entries yet.</p>';
        root.querySelectorAll('[data-entries] [data-del]').forEach((b) => b.addEventListener('click', async () => {
          if (await Modal.confirm('Delete this entry?', 'It will be permanently removed from this device.', 'Delete', true)) {
            Store.set('incidents', list().filter((x) => x.id !== b.dataset.del)); draw();
          }
        }));
      };
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const f = new FormData(form);
        if (!f.get('when') || !String(f.get('what') || '').trim()) { form.querySelector('.form-err').textContent = 'Please add the date/time and what happened.'; return; }
        const entry = { id: uid(), created: Date.now() };
        ['when', 'place', 'what', 'who', 'witnesses', 'evidence'].forEach((k) => { entry[k] = String(f.get(k) || '').trim(); });
        Store.set('incidents', [entry].concat(list()));
        form.reset(); form.when.value = now.toISOString().slice(0, 16); form.querySelector('.form-err').textContent = '';
        toast('Entry saved on this device.', 'ok'); draw();
      });
      root.querySelector('[data-export]').addEventListener('click', () => {
        const items = list();
        if (!items.length) { toast('No entries to export.'); return; }
        const txt = 'INCIDENT RECORD — exported ' + new Date().toLocaleString() + '\n\n' + items.map((x, i) =>
          '#' + (i + 1) + '  ' + fmt.dateTime(x.when) + '\nPlace: ' + (x.place || '-') + '\nWhat happened:\n' + x.what + '\nPerson(s) involved: ' + (x.who || '-') + '\nWitnesses: ' + (x.witnesses || '-') + '\nEvidence: ' + (x.evidence || '-') + '\n').join('\n----------------------------------------\n\n');
        download('incident-record.txt', txt);
      });
      draw();
    }
  };

  /* ======================================================================
     DOMESTIC VIOLENCE SUPPORT
     ====================================================================== */
  Views['dv-support'] = {
    title: 'Domestic Violence Support',
    render() {
      const dv = C.dv;
      return pageHead('Support for domestic violence', 'Abuse at home is never your fault. You have legal rights and people who can help — confidentially.') +
        '<div class="note warn">' + icon('lock') + '<div><strong>Staying safe online:</strong> If someone checks your phone, use a private/incognito window and press <strong>Quick exit</strong> (top of the page) or <kbd>Esc</kbd> twice to leave instantly. The safety plan below is not saved on this device.</div></div>' +
        '<div class="row gap wrap mt"><a class="btn danger big" href="tel:112">' + icon('phone') + 'In danger now? Call 112</a><a class="btn primary big" href="tel:181">' + icon('phone') + 'Women Helpline 181</a></div>' +
        '<div class="section-head mt-l"><h2>Recognising domestic violence</h2><p class="muted">Under the PWDVA 2005, domestic violence is more than physical harm.</p></div>' +
        '<div class="grid three">' + dv.forms.map((f) => '<div class="card"><h3>' + esc(f.title) + '</h3><p class="muted">' + esc(f.text) + '</p></div>').join('') + '</div>' +
        '<div class="section-head mt-l"><h2>Your rights under the law</h2></div>' +
        '<div class="grid three">' + dv.rights.map((r) => '<div class="card"><h3>' + icon('scale', 'sm') + esc(r.title) + '</h3><p class="muted">' + esc(r.text) + '</p></div>').join('') + '</div>' +
        '<div class="grid two mt">' +
          '<div class="card"><h2>' + icon('heart') + 'Where to get help</h2><ul class="list">' + dv.help.map((h) => '<li><div><strong>' + esc(h.title) + '</strong><span class="muted small">' + esc(h.text) + '</span></div></li>').join('') + '</ul></div>' +
          '<div class="card"><h2>' + icon('shield') + 'Personal safety plan</h2><p class="muted small">Tick what you\'ve prepared. Nothing here is saved.</p><ul class="checklist">' +
            dv.safetyPlan.map((s, i) => '<li><label><input type="checkbox" id="sp' + i + '"><span>' + esc(s) + '</span></label></li>').join('') + '</ul></div>' +
        '</div>' +
        '<div class="card mt"><h2>' + icon('file') + 'How to take legal action</h2><ol class="steps">' +
          '<li>Contact the <strong>Protection Officer</strong> of your district (through 181, a One Stop Centre, or the district WCD office) to file a Domestic Incident Report.</li>' +
          '<li>Apply to the Magistrate for protection, residence, monetary or custody orders. The first hearing is ordinarily within 3 days of filing.</li>' +
          '<li>For criminal action, file an FIR for cruelty (BNS Sec. 85–86), dowry harassment, or assault.</li>' +
          '<li>Get free legal aid through the District Legal Services Authority (15100).</li></ol>' +
          '<a class="btn ghost sm" href="#/complaint">Read the complaint guide ' + icon('chevron', 'sm') + '</a></div>';
    }
  };

  /* ======================================================================
     SAFETY GADGETS
     ====================================================================== */
  Views.gadgets = {
    title: 'Safety Gadgets',
    render() {
      return pageHead('Safety gadgets & protective equipment', 'What common personal safety devices do, when they help, and how to use them responsibly.') +
        '<div class="gadgets">' + C.gadgets.map((g) =>
          '<article class="card gadget"><div class="row gap-s"><div class="module-ic amber">' + icon(g.icon) + '</div><h3>' + esc(g.name) + '</h3></div>' +
          '<p>' + esc(g.what) + '</p>' +
          '<p class="small"><strong>Useful for:</strong> ' + esc(g.useful) + '</p>' +
          '<details class="acc inline"><summary>Tips for use' + icon('chevron', 'chev') + '</summary><ul class="bullets small">' + g.tips.map((t) => '<li>' + esc(t) + '</li>').join('') + '</ul></details>' +
          '<p class="legal">' + icon('scale', 'sm') + '<span>' + esc(g.legal) + '</span></p>' +
          '<a class="btn ghost sm" href="https://www.google.com/search?tbm=shop&q=' + encodeURIComponent(g.query) + '" target="_blank" rel="noopener">Find options ' + icon('external', 'sm') + '</a></article>').join('') + '</div>' +
        '<div class="note mt">' + icon('info') + '<div>Gadgets support — but don\'t replace — awareness and a plan. Check local laws and airline rules before carrying any protective device, buy from reputable sellers, and practise using it. Your phone, with this app and trusted contacts, is your most important safety tool.</div></div>';
    }
  };
})();
