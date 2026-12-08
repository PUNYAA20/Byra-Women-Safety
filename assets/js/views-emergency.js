/* ==========================================================================
   Suraksha — Emergency views: Dashboard, SOS, Contacts, Location, Alerts, Settings
   ========================================================================== */
(function () {
  'use strict';
  const Views = (window.Views = window.Views || {});

  const MODULES = [
    { route: '#/sos', title: 'Emergency SOS', desc: 'One-tap distress alert with location', icon: 'alert', tone: 'rose' },
    { route: '#/contacts', title: 'Emergency Contacts', desc: 'Your trusted support network', icon: 'users', tone: 'violet' },
    { route: '#/location', title: 'Location Sharing', desc: 'Share where you are, live', icon: 'pin', tone: 'teal' },
    { route: '#/alerts', title: 'Notifications', desc: 'History of alerts sent', icon: 'bell', tone: 'amber' },
    { route: '#/community', title: 'Community Stories', desc: 'Share & learn from experiences', icon: 'message', tone: 'violet' },
    { route: '#/crime', title: 'Crime Awareness', desc: 'Crime-rate charts & map', icon: 'chart', tone: 'rose' },
    { route: '#/safety', title: 'Safety Tips', desc: 'Prevention for everyday life', icon: 'shield', tone: 'teal' },
    { route: '#/self-defence', title: 'Self-Defence', desc: 'Techniques & escape strategies', icon: 'gadget', tone: 'amber' },
    { route: '#/laws', title: 'Women\'s Safety Laws', desc: 'Your legal rights in India', icon: 'scale', tone: 'violet' },
    { route: '#/complaint', title: 'Complaint Guide', desc: 'FIR, Zero FIR & reporting', icon: 'file', tone: 'teal' },
    { route: '#/dv-support', title: 'Domestic Violence Support', desc: 'Rights, help & safety plan', icon: 'heart', tone: 'rose' },
    { route: '#/gadgets', title: 'Safety Gadgets', desc: 'Protective equipment guide', icon: 'spray', tone: 'amber' }
  ];
  Views.MODULES = MODULES;

  /* ---------- Shared bits ---------- */
  const helplineStrip = (limit) =>
    '<div class="helplines">' + Content.helplines.slice(0, limit || 8).map((h) =>
      '<a class="helpline ' + (h.primary ? 'primary' : '') + '" href="tel:' + h.number + '">' +
      '<span class="hl-num">' + esc(h.display || h.number) + '</span>' +
      '<span class="hl-name">' + esc(h.name) + '</span>' +
      '<span class="hl-desc">' + esc(h.desc) + '</span></a>').join('') + '</div>';
  Views.helplineStrip = helplineStrip;

  /* Glowing SOS orb with rotating halo and ripple waves */
  Views.orb = (size) =>
    '<div class="orb-wrap ' + (size || '') + '">' +
      '<div class="orb-halo"></div><span class="ripple"></span><span class="ripple r2"></span><span class="ripple r3"></span>' +
      '<button class="sos-btn" data-sos aria-label="Activate emergency SOS"><span>SOS</span><small>Tap for help</small></button>' +
    '</div>';

  const noContactsNote = () =>
    '<div class="note warn">' + icon('alert') + '<div><strong>No emergency contacts yet.</strong> SOS alerts need at least one trusted contact. <a href="#/contacts">Add contacts now</a>.</div></div>';

  function contactActions(c, message) {
    return '<div class="contact-actions">' +
      '<a class="btn sm" href="' + Msg.sms(c.phone, message) + '">' + icon('message') + 'SMS</a>' +
      '<a class="btn sm wa" href="' + Msg.whatsapp(c.phone, message) + '" target="_blank" rel="noopener">' + icon('send') + 'WhatsApp</a>' +
      '<a class="btn sm ghost" href="' + Msg.tel(c.phone) + '">' + icon('phone') + 'Call</a></div>';
  }

  /* Sheet that lets the user send a composed message through their own device */
  function sendSheet(title, message, note) {
    const contacts = Contacts.sorted();
    const body = contacts.length
      ? '<a class="btn primary block" href="' + Msg.sms(contacts.map((c) => c.phone), message) + '">' + icon('message') + 'Send SMS to all ' + contacts.length + ' contact(s)</a>' +
        '<ul class="sheet-list">' + contacts.map((c) => '<li><div><strong>' + esc(c.name) + '</strong><span class="muted small">' + esc(c.phone) + '</span></div>' + contactActions(c, message) + '</li>').join('') + '</ul>'
      : noContactsNote();
    Modal.open(
      '<div class="row between"><h2>' + esc(title) + '</h2><button class="icon-btn" data-close aria-label="Close">' + icon('x') + '</button></div>' +
      (note ? '<p class="muted small">' + note + '</p>' : '') +
      '<label class="lbl">Message</label><textarea class="msg-preview" readonly rows="4">' + esc(message) + '</textarea>' +
      body +
      '<div class="row gap wrap mt"><button class="btn ghost" data-share>' + icon('share') + 'Share via…</button><button class="btn ghost" data-copy>' + icon('file') + 'Copy message</button></div>',
      (d) => {
        d.querySelector('[data-share]').onclick = () => Msg.share(title, message);
        d.querySelector('[data-copy]').onclick = async () => {
          try { await navigator.clipboard.writeText(message); toast('Copied to clipboard.', 'ok'); } catch (e) { toast('Copy failed — select the text manually.', 'warn'); }
        };
      }
    );
  }
  Views.sendSheet = sendSheet;

  /* ---------- Readiness ---------- */
  async function readinessState() {
    const s = Settings.get();
    const manual = Store.get('readiness', {});
    const perm = await Geo.permission();
    const state = {
      contacts: Contacts.all().length >= 2,
      profile: !!(s.name && s.name.trim()),
      location: perm === 'granted' || !!Geo.last(),
      test: Alerts.all().some((a) => a.type === 'test'),
      helplines: !!manual.helplines,
      complaint: !!manual.complaint,
      selfdef: !!manual.selfdef
    };
    const done = Object.values(state).filter(Boolean).length;
    return { state, done, total: Content.readiness.length, pct: Math.round((done / Content.readiness.length) * 100) };
  }
  Views.readinessState = readinessState;

  function ring(pct, size) {
    const r = 26, C = 2 * Math.PI * r;
    return '<svg class="ring" width="' + (size || 64) + '" height="' + (size || 64) + '" viewBox="0 0 64 64" aria-hidden="true">' +
      '<circle cx="32" cy="32" r="' + r + '" class="ring-bg"/>' +
      '<circle cx="32" cy="32" r="' + r + '" class="ring-fg" stroke-dasharray="' + C.toFixed(1) + '" stroke-dashoffset="' + (C * (1 - pct / 100)).toFixed(1) + '"/>' +
      '<text x="32" y="37" text-anchor="middle">' + pct + '%</text></svg>';
  }

  /* ======================================================================
     DASHBOARD
     ====================================================================== */
  Views.dashboard = {
    title: 'Dashboard',
    render() {
      const s = Settings.get();
      const contacts = Contacts.all();
      const last = Geo.last();
      const lastAlert = Alerts.all()[0];
      const first = s.name ? esc(s.name.split(' ')[0]) : '';
      const ticker = ['You are not alone', '112 · National Emergency', '181 · Women Helpline', 'Trust your instincts', '1930 · Cyber Crime', 'Zero FIR at any police station', '7827-170-170 · NCW', 'Speak up. Reach out.', '15100 · Free legal aid'];
      return '' +
        '<section class="hero">' +
          '<div class="hero-copy">' +
            '<span class="pill-badge"><span class="live-dot"></span>' + (first ? 'Hi ' + first + ' — Suraksha is watching out for you' : 'Women\'s Safety &amp; Empowerment Platform') + '</span>' +
            '<h1 class="display">Help is <em>one press</em> away.</h1>' +
            '<p class="lead">Suraksha alerts the people you trust with your live location in seconds, and supports you before, during and after any situation.</p>' +
            '<div class="row gap wrap hero-cta"><a class="btn sos-cta big" href="tel:112">' + icon('phone') + 'Call 112</a><a class="btn glass big" href="tel:181">' + icon('phone') + 'Women Helpline 181</a></div>' +
            '<div class="trigger-chips"><span>' + icon('alert', 'sm') + 'Tap the orb</span><span>' + icon('volume', 'sm') + 'Hold volume key 2s</span><span><kbd>S</kbd>Hold 2s on keyboard</span></div>' +
          '</div>' +
          '<div class="hero-visual">' + Views.orb('') +
            '<div class="float-chip c1">' + icon('pin') + '<span><b>Live location</b><small>' + (last ? 'Updated ' + fmt.ago(last.time) : 'GPS ready') + '</small></span></div>' +
            '<div class="float-chip c2">' + icon('users') + '<span><b>' + contacts.length + ' trusted</b><small>contacts on alert</small></span></div>' +
            '<div class="float-chip c3">' + icon('bell') + '<span><b>Instant alert</b><small>SMS · WhatsApp</small></span></div>' +
          '</div>' +
        '</section>' +

        '<div class="marquee" aria-hidden="true"><div class="marquee-track">' +
          ticker.concat(ticker).map((t) => '<span>' + esc(t) + '</span><i>✦</i>').join('') + '</div></div>' +

        '<section class="tiles">' +
          '<a class="tile" href="#/contacts"><div class="tile-ic violet">' + icon('users') + '</div><div><span class="tile-k">' + contacts.length + '</span><span class="tile-l">Emergency contacts</span></div>' + (contacts.length ? '' : '<span class="badge warn">Add now</span>') + '</a>' +
          '<a class="tile" href="#/location"><div class="tile-ic teal">' + icon('pin') + '</div><div><span class="tile-k small">' + (last ? fmt.ago(last.time) : 'Not yet') + '</span><span class="tile-l">' + (window.LocTrack && LocTrack.watchId != null ? 'Live tracking on' : 'Last known location') + '</span></div></a>' +
          '<a class="tile" href="#/alerts"><div class="tile-ic amber">' + icon('bell') + '</div><div><span class="tile-k small">' + (lastAlert ? fmt.ago(lastAlert.time) : 'None') + '</span><span class="tile-l">Last alert' + (lastAlert ? ' · ' + esc(lastAlert.type) : '') + '</span></div></a>' +
          '<a class="tile" href="#/safety" data-ready><div class="tile-ring">' + ring(0, 52) + '</div><div><span class="tile-k small">Safety readiness</span><span class="tile-l" data-ready-l>Checking…</span></div></a>' +
        '</section>' +
        (Auth.available && !Auth.user
          ? '<div class="promo"><div class="promo-ic">' + icon('cloud') + '</div><div class="grow"><b>Never lose your emergency contacts</b><span>Create a free account to back them up and use the same SOS setup on any device.</span></div>' +
            '<div class="row gap-s"><a class="btn primary" href="#/signup">' + icon('sparkle') + 'Create account</a><a class="btn ghost" href="#/login">Sign in</a></div></div>'
          : '') +

        '<section class="section"><div class="section-head"><span class="eyebrow-chip">12 modules · one platform</span><h2 class="h-xl">Everything in <em>one place</em></h2><p class="muted">Prevention, emergency response and support after an incident, all connected.</p></div>' +
          '<div class="bento">' + MODULES.map((m, i) =>
            '<a class="module' + (i === 0 ? ' feature' : i === 1 ? ' wide' : '') + '" href="' + m.route + '">' +
              '<span class="m-num">' + String(i + 1).padStart(2, '0') + '</span>' + icon('external', 'm-arrow') +
              '<div class="module-ic ' + m.tone + '">' + icon(m.icon) + '</div>' +
              '<div class="m-text"><h3>' + esc(m.title) + '</h3><p>' + esc(m.desc) + '</p></div>' +
              (i === 0 ? '<span class="m-cta">Open emergency mode ' + icon('chevron', 'sm') + '</span>' : '') +
            '</a>').join('') +
          '</div></section>' +

        '<section class="section"><div class="section-head"><span class="eyebrow-chip">Your safety journey</span><h2 class="h-xl">With you <em>at every step</em></h2></div>' +
          '<div class="journey">' +
            stage('01', 'Before', 'Prevention & preparation', 'shield', [['Add trusted contacts', '#/contacts'], ['Learn safety precautions', '#/safety'], ['Explore crime-rate data', '#/crime'], ['Learn self-defence', '#/self-defence'], ['Know your legal rights', '#/laws']]) +
            stage('02', 'During', 'Immediate assistance', 'alert', [['Activate the SOS alert', '#/sos'], ['Share your live location', '#/location'], ['Notify emergency contacts', '#/sos'], ['Call 112 / 181', 'tel:112']]) +
            stage('03', 'After', 'Awareness & support', 'heart', [['Complaint-filing guidance', '#/complaint'], ['Domestic violence support', '#/dv-support'], ['Share your experience', '#/community'], ['Safety gadget guide', '#/gadgets']]) +
          '</div></section>' +

        '<section class="section"><div class="section-head"><span class="eyebrow-chip">Free · 24×7</span><h2 class="h-xl">Helplines <em>one tap</em> away</h2></div>' + helplineStrip() + '</section>';

      function stage(n, when, title, ic, items) {
        return '<div class="stage stage-' + when.toLowerCase() + '"><div class="stage-top"><span class="stage-node">' + icon(ic) + '</span><span class="stage-n">' + n + '</span></div>' +
          '<p class="stage-when">' + when + ' an emergency</p><h3>' + title + '</h3><ul>' +
          items.map((i) => '<li><a href="' + i[1] + '">' + icon('chevron', 'sm') + esc(i[0]) + '</a></li>').join('') + '</ul></div>';
      }
    },
    mount(root) {
      root.querySelector('[data-sos]').addEventListener('click', () => SOS.request('button'));
      readinessState().then((r) => {
        const t = root.querySelector('[data-ready]');
        if (!t) return;
        t.querySelector('.tile-ring').innerHTML = ring(r.pct, 52);
        t.querySelector('[data-ready-l]').textContent = r.done + ' of ' + r.total + ' steps done';
      });
    }
  };

  /* ======================================================================
     SOS
     ====================================================================== */
  Views.sos = {
    title: 'Emergency SOS',
    render() { return SOS.active ? renderActive() : renderIdle(); },
    mount(root) {
      let wasActive = SOS.active;
      let mapCtl = null;
      let currentKind = 'sos';
      let lastMsg = null;
      let tick = null;

      const bindIdle = () => {
        root.querySelector('[data-sos]').addEventListener('click', () => SOS.request('button'));
        const t = root.querySelector('[data-test]');
        if (t) t.addEventListener('click', async () => {
          if (!Contacts.all().length) { toast('Add an emergency contact first.', 'warn'); location.hash = '#/contacts'; return; }
          let pt = Geo.last();
          try { pt = await Geo.get(8000); } catch (e) { /* use last known */ }
          const r = await SOS.dispatch('test', pt);
          if (!Api.sms) sendSheet('Send test alert', r.message, 'Your browser opens your messaging app with the alert ready — just press send.');
        });
      };

      const bindActive = () => {
        const mapEl = root.querySelector('#sos-map');
        if (SOS.position) mapCtl = MapUtil.point(mapEl, SOS.position);
        root.querySelector('[data-siren]').addEventListener('click', () => Siren.toggle());
        root.querySelector('[data-update]').addEventListener('click', async (e) => {
          e.currentTarget.disabled = true;
          currentKind = 'update';
          await SOS.sendUpdate(false);
          toast(Api.sms ? 'Updated location sent.' : 'Location refreshed — tap "Send SMS to all" to send it.', 'ok');
        });
        root.querySelector('[data-share]').addEventListener('click', () => Msg.share('Emergency SOS', SOS.buildMessage(currentKind, SOS.position)));
        root.querySelector('[data-end]').addEventListener('click', endFlow);
        tick = setInterval(updateDynamic, 1000);
        updateDynamic();
      };

      function updateDynamic() {
        if (!SOS.active) return;
        const el = (s) => root.querySelector(s);
        const elapsed = el('[data-elapsed]');
        if (elapsed) elapsed.textContent = fmt.ago(SOS.startedAt).replace(' ago', '') + ' elapsed';
        const pt = SOS.position;
        const locText = el('[data-loc-text]');
        if (locText) {
          locText.innerHTML = pt
            ? '<strong>' + pt.lat.toFixed(5) + ', ' + pt.lng.toFixed(5) + '</strong> · ±' + pt.accuracy + ' m · updated ' + fmt.ago(pt.time) +
              ' · <a href="' + Geo.mapsLink(pt) + '" target="_blank" rel="noopener">Open in Maps</a>'
            : '<span class="text-warn">' + esc(SOS.locError || 'Acquiring GPS location…') + '</span>';
        }
        if (pt) {
          if (!mapCtl) mapCtl = MapUtil.point(el('#sos-map'), pt);
          else if (mapCtl.lastTime !== pt.time) { mapCtl.move(pt); mapCtl.lastTime = pt.time; }
        }
        const msg = SOS.buildMessage(currentKind, pt);
        if (msg !== lastMsg) {
          lastMsg = msg;
          const ta = el('[data-msg]');
          if (ta) ta.value = msg;
          const all = el('[data-sms-all]');
          const contacts = Contacts.sorted();
          if (all) all.href = Msg.sms(contacts.map((c) => c.phone), msg);
          root.querySelectorAll('[data-contact]').forEach((li) => {
            const c = contacts.find((x) => x.id === li.dataset.contact);
            if (c) li.querySelector('.contact-actions').outerHTML = contactActions(c, msg);
          });
        }
        const sirenBtn = el('[data-siren]');
        if (sirenBtn) {
          sirenBtn.classList.toggle('on', Siren.on);
          sirenBtn.innerHTML = icon(Siren.on ? 'mute' : 'volume') + (Siren.on ? 'Stop alarm' : 'Sound alarm');
        }
        const upd = el('[data-update]');
        if (upd) upd.disabled = false;
      }

      async function endFlow() {
        Modal.open(
          '<h2>Are you safe now?</h2><p class="muted">Ending the emergency stops location tracking and the alarm.</p>' +
          '<div class="stack gap"><button class="btn primary block" data-safe>' + icon('check') + 'I\'m safe — notify my contacts</button>' +
          '<button class="btn ghost block" data-quiet>End without notifying</button>' +
          '<button class="btn ghost block" data-close>Keep emergency active</button></div>',
          (d) => {
            d.querySelector('[data-safe]').onclick = async () => {
              Modal.close();
              const r = await SOS.end(true);
              if (r && !Api.sms && r.contacts.length) sendSheet('Tell your contacts you\'re safe', r.message);
              toast('Emergency ended. We\'re glad you\'re safe.', 'ok');
            };
            d.querySelector('[data-quiet]').onclick = async () => { Modal.close(); await SOS.end(false); toast('Emergency ended.'); };
          }
        );
      }

      const rebuild = () => {
        clearInterval(tick);
        if (mapCtl) { mapCtl.destroy(); mapCtl = null; }
        root.innerHTML = Views.sos.render();
        currentKind = 'sos';
        lastMsg = null;
        if (SOS.active) bindActive(); else bindIdle();
      };

      if (SOS.active) bindActive(); else bindIdle();

      const off = SOS.on(() => {
        if (SOS.active !== wasActive) { wasActive = SOS.active; rebuild(); }
        else updateDynamic();
      });
      const onSiren = () => updateDynamic();
      document.addEventListener('siren:change', onSiren);
      return () => { off(); clearInterval(tick); document.removeEventListener('siren:change', onSiren); if (mapCtl) mapCtl.destroy(); };
    }
  };

  function renderIdle() {
    const s = Settings.get();
    const contacts = Contacts.sorted();
    return '' +
      '<section class="sos-idle">' +
        Views.orb('xl') +
        '<p class="muted center">' + (Number(s.countdown) > 0 ? 'A ' + s.countdown + '-second countdown lets you cancel accidental presses.' : 'Alerts send immediately (no countdown).') + ' <a href="#/settings">Change</a></p>' +
        '<div class="row gap wrap center"><a class="btn ghost" href="tel:112">' + icon('phone') + 'Call 112</a><a class="btn ghost" href="tel:181">' + icon('phone') + 'Call 181</a></div>' +
      '</section>' +
      '<div class="grid two">' +
        '<div class="card"><h2>' + icon('users') + 'Who will be alerted</h2>' +
          (contacts.length
            ? '<ul class="list">' + contacts.map((c) => '<li><div class="avatar">' + esc(c.name.charAt(0).toUpperCase()) + '</div><div><strong>' + esc(c.name) + (c.primary ? ' <span class="badge">Primary</span>' : '') + '</strong><span class="muted small">' + esc(c.relation || 'Contact') + ' · ' + esc(c.phone) + '</span></div></li>').join('') + '</ul><a class="btn ghost sm mt" href="#/contacts">Manage contacts</a>'
            : noContactsNote()) +
        '</div>' +
        '<div class="card"><h2>' + icon('alert') + 'What happens when you press SOS</h2><ol class="steps">' +
          '<li>A short countdown starts — tap <em>Cancel</em> if it was accidental.</li>' +
          '<li>Your current GPS location is captured (with permission).</li>' +
          '<li>An emergency message with a Google Maps link is prepared for all your contacts' + (Api.sms ? ' and <strong>sent automatically by SMS</strong>.' : ' — your messaging app opens with it ready to send.') + '</li>' +
          '<li>Your location keeps updating; you can resend it' + (Api.sms ? ' (auto-sent every ' + s.autoUpdateMins + ' min).' : '.') + '</li>' +
          '<li>When you\'re safe, end the alert and let everyone know.</li></ol></div>' +
        '<div class="card"><h2>' + icon('volume') + 'Ways to trigger SOS</h2><ul class="bullets">' +
          '<li><strong>SOS button</strong> — on the dashboard, this page, or the floating button.</li>' +
          '<li><strong>Volume key long press</strong> — hold for 2 s. ' + (s.volumeTrigger ? '<span class="badge ok">On</span>' : '<span class="badge">Off</span>') + '<br><span class="muted small">Works where the device/browser passes volume keys to web pages (e.g. Android app wrapper, some browsers). Most mobile browsers keep these keys for themselves.</span></li>' +
          '<li><strong>Keyboard</strong> — hold <kbd>S</kbd> for 2 s. ' + (s.keyTrigger ? '<span class="badge ok">On</span>' : '<span class="badge">Off</span>') + '</li></ul></div>' +
        '<div class="card"><h2>' + icon('check') + 'Test your setup</h2><p class="muted">Send a clearly-marked test message so your contacts know they\'re on your list and you know the flow works.</p><button class="btn primary" data-test>' + icon('send') + 'Send test alert</button>' +
          '<p class="muted small mt">' + (Api.sms ? 'SMS gateway connected — alerts are sent automatically.' : 'Delivery: via your device\'s SMS/WhatsApp. To send automatically, run the server with an SMS gateway (see README).') + '</p></div>' +
      '</div>';
  }

  function renderActive() {
    const contacts = Contacts.sorted();
    const msg = SOS.buildMessage('sos', SOS.position);
    return '' +
      '<section class="sos-banner" role="alert">' +
        '<div class="pulse"></div>' +
        '<div class="grow"><h1>Emergency alert active</h1><p>Started at ' + fmt.time(SOS.startedAt) + ' · <span data-elapsed></span></p></div>' +
        '<button class="btn light" data-siren></button>' +
      '</section>' +
      '<div class="grid two">' +
        '<div class="card"><h2>' + icon('pin') + 'Your live location</h2><div class="map" id="sos-map"><div class="map-fallback">' + icon('nav') + '<span>Getting your location…</span></div></div><p class="small mt" data-loc-text></p>' +
          '<div class="row gap wrap mt"><button class="btn primary" data-update>' + icon('refresh') + 'Send updated location</button><a class="btn ghost" href="tel:112">' + icon('phone') + 'Call 112</a></div></div>' +
        '<div class="card"><h2>' + icon('bell') + 'Notify your contacts</h2>' +
          (Api.sms
            ? '<div class="note ok">' + icon('check') + '<div>Alert sent automatically by SMS. Use the buttons below to also reach contacts on WhatsApp or by call.</div></div>'
            : '<div class="note">' + icon('info') + '<div>Tap <strong>Send SMS to all</strong> — your messaging app opens with the alert and location filled in. Press send.</div></div>') +
          (contacts.length
            ? '<textarea class="msg-preview" data-msg readonly rows="5">' + esc(msg) + '</textarea>' +
              '<a class="btn danger block big" data-sms-all href="' + Msg.sms(contacts.map((c) => c.phone), msg) + '">' + icon('message') + 'Send SMS to all ' + contacts.length + '</a>' +
              '<ul class="sheet-list">' + contacts.map((c) => '<li data-contact="' + esc(c.id) + '"><div><strong>' + esc(c.name) + '</strong><span class="muted small">' + esc(c.phone) + '</span></div>' + contactActions(c, msg) + '</li>').join('') + '</ul>'
            : noContactsNote()) +
          '<button class="btn ghost mt" data-share>' + icon('share') + 'Share via another app</button>' +
        '</div>' +
      '</div>' +
      '<div class="end-row"><button class="btn success big" data-end>' + icon('check') + 'I\'m safe — end emergency</button></div>';
  }

  /* ======================================================================
     CONTACTS
     ====================================================================== */
  const RELATIONS = ['Parent', 'Sibling', 'Partner', 'Friend', 'Relative', 'Colleague', 'Neighbour', 'Other'];

  function contactForm(c) {
    c = c || {};
    return '<form class="form" data-contact-form novalidate>' +
      '<div class="field"><label for="cf-name">Name</label><input id="cf-name" name="name" required maxlength="60" autocomplete="name" value="' + esc(c.name || '') + '" placeholder="e.g. Priya Sharma"></div>' +
      '<div class="field"><label for="cf-phone">Phone number</label><input id="cf-phone" name="phone" required type="tel" inputmode="tel" maxlength="20" autocomplete="tel" value="' + esc(c.phone || '') + '" placeholder="10-digit mobile or +country code"></div>' +
      '<div class="field"><label for="cf-rel">Relationship</label><select id="cf-rel" name="relation">' + RELATIONS.map((r) => '<option' + (c.relation === r ? ' selected' : '') + '>' + r + '</option>').join('') + '</select></div>' +
      '<label class="check"><input type="checkbox" name="primary"' + (c.primary ? ' checked' : '') + '> Primary contact (listed first)</label>' +
      '<p class="form-err" aria-live="polite"></p>' +
      '<div class="row gap end">' + (c.id ? '<button type="button" class="btn ghost" data-close>Cancel</button>' : '') + '<button class="btn primary" type="submit">' + icon(c.id ? 'check' : 'plus') + (c.id ? 'Save changes' : 'Add contact') + '</button></div></form>';
  }

  function bindContactForm(form, existing, onDone) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const f = new FormData(form);
      const name = String(f.get('name') || '').trim();
      const phone = String(f.get('phone') || '').trim();
      const err = form.querySelector('.form-err');
      if (!name) { err.textContent = 'Please enter a name.'; return; }
      if (!Msg.valid(phone)) { err.textContent = 'Please enter a valid phone number (10-digit Indian mobile or +country code).'; return; }
      const dup = Contacts.all().find((x) => Msg.clean(x.phone) === Msg.clean(phone) && (!existing || x.id !== existing.id));
      if (dup) { err.textContent = 'This number is already saved as ' + dup.name + '.'; return; }
      Contacts.upsert({ id: existing ? existing.id : undefined, name, phone, relation: f.get('relation'), primary: !!f.get('primary'), addedAt: existing ? existing.addedAt : Date.now() });
      toast(existing ? 'Contact updated.' : name + ' added to your emergency contacts.', 'ok');
      onDone();
    });
  }

  Views.contacts = {
    title: 'Emergency Contacts',
    render() {
      const list = Contacts.sorted();
      const canPick = 'contacts' in navigator && 'ContactsManager' in window;
      return '' +
        '<div class="page-head"><div><h1>Emergency contacts</h1><p class="muted">The trusted people who receive your SOS alerts and location. Add at least two.</p></div></div>' +
        '<div class="grid side">' +
          '<div class="card"><h2>' + icon('plus') + 'Add a contact</h2>' + contactForm() +
            (canPick ? '<div class="divider"><span>or</span></div><button class="btn ghost block" data-pick>' + icon('users') + 'Pick from phone contacts</button>' : '') +
          '</div>' +
          '<div class="card"><div class="row between"><h2>' + icon('users') + 'Your network <span class="count">' + list.length + '</span></h2></div>' +
            (list.length
              ? '<ul class="list contacts">' + list.map((c) =>
                  '<li><div class="avatar">' + esc(c.name.charAt(0).toUpperCase()) + '</div>' +
                  '<div class="grow"><strong>' + esc(c.name) + (c.primary ? ' <span class="badge">' + icon('star') + 'Primary</span>' : '') + '</strong><span class="muted small">' + esc(c.relation || '') + ' · <a href="' + Msg.tel(c.phone) + '">' + esc(c.phone) + '</a></span></div>' +
                  '<div class="row gap-s"><a class="icon-btn" href="' + Msg.tel(c.phone) + '" aria-label="Call ' + esc(c.name) + '">' + icon('phone') + '</a>' +
                  '<button class="icon-btn" data-edit="' + esc(c.id) + '" aria-label="Edit ' + esc(c.name) + '">' + icon('edit') + '</button>' +
                  '<button class="icon-btn danger" data-del="' + esc(c.id) + '" aria-label="Remove ' + esc(c.name) + '">' + icon('trash') + '</button></div></li>').join('') + '</ul>'
              : '<div class="empty">' + icon('users') + '<p>No contacts yet. Add family members or friends who can respond quickly.</p></div>') +
            (list.length === 1 ? '<div class="note warn mt">' + icon('info') + '<div>Add a second contact in case the first one can\'t be reached.</div></div>' : '') +
          '</div>' +
        '</div>' +
        '<div class="card mt"><h2>' + icon('info') + 'Choosing good emergency contacts</h2><ul class="bullets cols">' +
          '<li>People who usually answer their phone quickly.</li><li>At least one person who lives or works near you.</li>' +
          '<li>Tell them they\'re on your list and what an SOS from you means.</li><li>Your contacts are stored only on this device.</li></ul></div>';
    },
    mount(root, rerender) {
      bindContactForm(root.querySelector('[data-contact-form]'), null, rerender);
      root.querySelectorAll('[data-edit]').forEach((b) => b.addEventListener('click', () => {
        const c = Contacts.all().find((x) => x.id === b.dataset.edit);
        Modal.open('<h2>Edit contact</h2>' + contactForm(c), (d) => bindContactForm(d.querySelector('form'), c, () => { Modal.close(); rerender(); }));
      }));
      root.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', async () => {
        const c = Contacts.all().find((x) => x.id === b.dataset.del);
        if (await Modal.confirm('Remove ' + c.name + '?', 'They will no longer receive your emergency alerts.', 'Remove', true)) {
          Contacts.remove(c.id); toast('Contact removed.'); rerender();
        }
      }));
      const pick = root.querySelector('[data-pick]');
      if (pick) pick.addEventListener('click', async () => {
        try {
          const picked = await navigator.contacts.select(['name', 'tel'], { multiple: true });
          let added = 0;
          picked.forEach((p) => {
            const phone = (p.tel || [])[0];
            const name = (p.name || [])[0] || phone;
            if (phone && Msg.valid(phone) && !Contacts.all().some((x) => Msg.clean(x.phone) === Msg.clean(phone))) {
              Contacts.upsert({ name, phone, relation: 'Other', primary: false, addedAt: Date.now() }); added++;
            }
          });
          toast(added ? added + ' contact(s) added.' : 'No new contacts added.', added ? 'ok' : '');
          rerender();
        } catch (e) { /* user cancelled */ }
      });
    }
  };

  /* ======================================================================
     LOCATION
     ====================================================================== */
  window.LocTrack = window.LocTrack || { watchId: null, listeners: new Set() };

  Views.location = {
    title: 'Location Sharing',
    render() {
      const last = Geo.last();
      const shared = Store.get('lastShared', null);
      const tracking = LocTrack.watchId != null;
      return '' +
        '<div class="page-head"><div><h1>Location sharing</h1><p class="muted">Find your position and send it to your trusted contacts — useful when travelling alone or in unfamiliar places.</p></div></div>' +
        '<div class="grid side-r">' +
          '<div class="card pad-0"><div class="map tall" id="loc-map"><div class="map-fallback">' + icon('pin') + '<span>Tap “Find my location” to see the map.</span></div></div>' +
            '<div class="pad"><p data-loc>' + (last ? locLine(last) : '<span class="muted">No location yet.</span>') + '</p></div></div>' +
          '<div class="stack gap">' +
            '<div class="card"><h2>' + icon('nav') + 'Your location</h2>' +
              '<button class="btn primary block" data-find>' + icon('pin') + 'Find my location</button>' +
              '<button class="btn block mt" data-share-loc>' + icon('share') + 'Share with my contacts</button>' +
              '<label class="switch mt"><input type="checkbox" data-track' + (tracking ? ' checked' : '') + '><span class="slider"></span><span>Live tracking<small class="muted block">Keeps updating your position while this app is open.</small></span></label>' +
              '<p class="small muted mt" data-perm></p></div>' +
            '<div class="card"><h2>' + icon('clock') + 'Last shared location</h2>' +
              (shared ? '<p>' + locLine(shared) + '</p><p class="muted small">Shared ' + fmt.dateTime(shared.sharedAt) + (shared.to ? ' with ' + esc(shared.to) : '') + '</p>' : '<p class="muted">You haven\'t shared your location yet.</p>') + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="card mt"><h2>' + icon('shield') + 'Travelling alone?</h2><ul class="bullets cols">' +
          '<li>Share your location before you set off and when you arrive.</li><li>Turn on live tracking during cab or late-night journeys.</li>' +
          '<li>Your location is only sent when you choose to share it or trigger SOS.</li><li>Keep your phone charged — GPS uses extra battery.</li></ul></div>';
    },
    mount(root) {
      let mapCtl = null;
      const show = (pt) => {
        root.querySelector('[data-loc]').innerHTML = locLine(pt);
        if (!mapCtl) mapCtl = MapUtil.point(root.querySelector('#loc-map'), pt);
        else mapCtl.move(pt);
      };
      const last = Geo.last();
      if (last) show(last);

      Geo.permission().then((p) => {
        const el = root.querySelector('[data-perm]');
        if (el) el.textContent = p === 'granted' ? 'Location permission: allowed.' : p === 'denied' ? 'Location permission is blocked — enable it in your browser\'s site settings.' : 'You\'ll be asked for location permission.';
      });

      root.querySelector('[data-find]').addEventListener('click', async (e) => {
        const b = e.currentTarget; b.disabled = true; b.lastChild.textContent = 'Locating…';
        try { show(await Geo.get()); toast('Location found.', 'ok'); }
        catch (err) { toast(err.message, 'warn'); }
        b.disabled = false; b.lastChild.textContent = 'Find my location';
      });

      root.querySelector('[data-share-loc]').addEventListener('click', async () => {
        let pt = Geo.last();
        try { pt = await Geo.get(8000); show(pt); } catch (err) { if (!pt) { toast(err.message, 'warn'); return; } }
        const r = await SOS.dispatch('location', pt);
        Store.set('lastShared', Object.assign({}, pt, { sharedAt: Date.now(), to: r.contacts.map((c) => c.name).join(', ') }));
        if (!Api.sms) sendSheet('Share your location', r.message);
        else toast('Location sent to your contacts.', 'ok');
      });

      root.querySelector('[data-track]').addEventListener('change', (e) => {
        if (e.target.checked) {
          LocTrack.watchId = Geo.watch((pt) => LocTrack.listeners.forEach((fn) => fn(pt)), (err) => toast(err.message, 'warn'));
          toast('Live tracking on.', 'ok');
        } else {
          Geo.clear(LocTrack.watchId); LocTrack.watchId = null; toast('Live tracking off.');
        }
      });
      const onPt = (pt) => show(pt);
      LocTrack.listeners.add(onPt);
      return () => { LocTrack.listeners.delete(onPt); if (mapCtl) mapCtl.destroy(); };
    }
  };

  function locLine(pt) {
    return '<strong>' + pt.lat.toFixed(5) + ', ' + pt.lng.toFixed(5) + '</strong> <span class="muted">· ±' + pt.accuracy + ' m · ' + fmt.ago(pt.time) + '</span> · <a href="' + Geo.mapsLink(pt) + '" target="_blank" rel="noopener">Open in Maps ' + icon('external', 'sm') + '</a>';
  }

  /* ======================================================================
     ALERTS / NOTIFICATIONS
     ====================================================================== */
  const ALERT_META = {
    sos: { label: 'SOS alert', tone: 'rose', icon: 'alert' },
    update: { label: 'Location update', tone: 'amber', icon: 'refresh' },
    location: { label: 'Location shared', tone: 'teal', icon: 'pin' },
    safe: { label: 'Marked safe', tone: 'green', icon: 'check' },
    test: { label: 'Test alert', tone: 'violet', icon: 'bell' },
    ended: { label: 'Emergency ended', tone: 'gray', icon: 'x' }
  };
  const STATUS = { sent: 'Sent automatically', partial: 'Partly sent', failed: 'Gateway failed — sent manually', ready: 'Prepared for your device', sending: 'Sending…', 'no-contacts': 'No contacts saved', done: '' };

  Views.alerts = {
    title: 'Notifications',
    render() {
      const list = Alerts.all();
      const perm = 'Notification' in window ? Notification.permission : 'unsupported';
      return '' +
        '<div class="page-head"><div><h1>Emergency notifications</h1><p class="muted">Every alert, location share and status update you send — with time, location and recipients.</p></div>' +
          (list.length ? '<button class="btn ghost" data-clear>' + icon('trash') + 'Clear history</button>' : '') + '</div>' +
        '<div class="grid side-r">' +
          '<div class="card">' +
            (list.length
              ? '<ol class="timeline">' + list.map((a) => {
                  const m = ALERT_META[a.type] || ALERT_META.location;
                  return '<li><div class="tl-ic ' + m.tone + '">' + icon(m.icon) + '</div><div class="tl-body">' +
                    '<div class="row between wrap"><strong>' + m.label + '</strong><span class="muted small">' + fmt.dateTime(a.time) + '</span></div>' +
                    (a.message ? '<p class="tl-msg">' + esc(a.message) + '</p>' : '') +
                    '<div class="tl-meta">' +
                      (a.location ? '<a href="' + Geo.mapsLink(a.location) + '" target="_blank" rel="noopener">' + icon('pin', 'sm') + a.location.lat.toFixed(4) + ', ' + a.location.lng.toFixed(4) + '</a>' : '') +
                      (a.recipients && a.recipients.length ? '<span>' + icon('users', 'sm') + esc(a.recipients.join(', ')) + '</span>' : '') +
                      (STATUS[a.status] ? '<span class="badge ' + (a.status === 'sent' ? 'ok' : a.status === 'failed' || a.status === 'no-contacts' ? 'warn' : '') + '">' + STATUS[a.status] + '</span>' : '') +
                    '</div></div></li>';
                }).join('') + '</ol>'
              : '<div class="empty">' + icon('bell') + '<p>No alerts yet. Alerts you send will be listed here.</p><a class="btn ghost sm" href="#/sos">Send a test alert</a></div>') +
          '</div>' +
          '<div class="stack gap">' +
            '<div class="card"><h2>' + icon('bell') + 'How contacts are notified</h2><ul class="bullets">' +
              '<li>Each alert is a distinct message starting with <strong>EMERGENCY SOS</strong> so it stands apart from normal chats.</li>' +
              '<li>It includes a Google Maps link to your location, accuracy and time.</li>' +
              '<li>Location updates and an “I\'m safe” message follow as the situation changes.</li>' +
              '<li>' + (Api.sms ? '<strong>Automatic SMS is enabled</strong> through the server\'s gateway.' : 'Messages are sent through your phone\'s SMS / WhatsApp. Automatic SMS can be enabled on the server.') + '</li></ul></div>' +
            '<div class="card"><h2>' + icon('info') + 'Device notifications</h2><p class="muted small">Get on-screen confirmations and reminders on this device during an emergency.</p>' +
              (perm === 'granted' ? '<span class="badge ok">' + icon('check') + 'Enabled</span>'
                : perm === 'unsupported' ? '<span class="badge">Not supported in this browser</span>'
                : perm === 'denied' ? '<span class="badge warn">Blocked in browser settings</span>'
                : '<button class="btn primary sm" data-notify>Enable notifications</button>') + '</div>' +
          '</div>' +
        '</div>';
    },
    mount(root, rerender) {
      const c = root.querySelector('[data-clear]');
      if (c) c.addEventListener('click', async () => {
        if (await Modal.confirm('Clear alert history?', 'This removes the record of alerts on this device. It cannot be undone.', 'Clear', true)) { Alerts.clear(); rerender(); }
      });
      const n = root.querySelector('[data-notify]');
      if (n) n.addEventListener('click', async () => { await Notify.ask(); rerender(); });
      const on = () => rerender();
      document.addEventListener('alerts:change', on);
      return () => document.removeEventListener('alerts:change', on);
    }
  };

  /* ======================================================================
     SETTINGS
     ====================================================================== */
  Views.settings = {
    title: 'Settings',
    render() {
      const s = Settings.get();
      return '' +
        '<div class="page-head"><div><h1>Settings</h1><p class="muted">Personalise your SOS alerts. Everything is stored only on this device.</p></div></div>' +
        '<form class="grid two" data-settings>' +
          '<div class="card"><h2>' + icon('users') + 'Your details</h2>' +
            '<div class="field"><label for="s-name">Your name (shown in alerts)</label><input id="s-name" name="name" maxlength="60" value="' + esc(s.name) + '" placeholder="e.g. Ananya"></div>' +
            '<div class="field"><label for="s-med">Medical information (optional)</label><textarea id="s-med" name="medical" rows="3" maxlength="200" placeholder="Blood group, allergies, conditions…">' + esc(s.medical) + '</textarea></div>' +
            '<label class="check"><input type="checkbox" name="includeMedical"' + (s.includeMedical ? ' checked' : '') + '> Include medical info in SOS messages</label></div>' +
          '<div class="card"><h2>' + icon('alert') + 'SOS behaviour</h2>' +
            '<div class="field"><label for="s-cd">Countdown before sending</label><select id="s-cd" name="countdown">' +
              [0, 3, 5, 10].map((n) => '<option value="' + n + '"' + (Number(s.countdown) === n ? ' selected' : '') + '>' + (n ? n + ' seconds' : 'None — send immediately') + '</option>').join('') + '</select></div>' +
            '<div class="field"><label for="s-up">Location update reminder / auto-send</label><select id="s-up" name="autoUpdateMins">' +
              [0, 2, 5, 10].map((n) => '<option value="' + n + '"' + (Number(s.autoUpdateMins) === n ? ' selected' : '') + '>' + (n ? 'Every ' + n + ' minutes' : 'Off') + '</option>').join('') + '</select></div>' +
            '<label class="check"><input type="checkbox" name="siren"' + (s.siren ? ' checked' : '') + '> Sound a loud alarm when SOS is triggered</label>' +
            '<label class="check"><input type="checkbox" name="volumeTrigger"' + (s.volumeTrigger ? ' checked' : '') + '> Trigger SOS by long-pressing a volume key (where supported)</label>' +
            '<label class="check"><input type="checkbox" name="keyTrigger"' + (s.keyTrigger ? ' checked' : '') + '> Trigger SOS by holding the <kbd>S</kbd> key for 2 seconds</label></div>' +
          '<div class="card"><h2>' + icon('sun') + 'Appearance</h2><div class="field"><label for="s-theme">Theme</label><select id="s-theme" name="theme">' +
            [['auto', 'Match device'], ['light', 'Light'], ['dark', 'Dark']].map((t) => '<option value="' + t[0] + '"' + (s.theme === t[0] ? ' selected' : '') + '>' + t[1] + '</option>').join('') + '</select></div></div>' +
          '<div class="card"><h2>' + icon('lock') + 'Your data</h2><p class="muted small">Contacts, alerts and settings never leave this device unless you send them. Community stories you post are public.</p>' +
            '<p class="small">Server connection: ' + (Api.online ? '<span class="badge ok">Connected</span>' : '<span class="badge">Offline mode</span>') + ' · SMS gateway: ' + (Api.sms ? '<span class="badge ok">Enabled</span>' : '<span class="badge">Not configured</span>') + '</p>' +
            '<div class="row gap wrap"><button type="button" class="btn ghost" data-export>' + icon('download') + 'Export my data</button><button type="button" class="btn ghost danger-text" data-wipe>' + icon('trash') + 'Delete all data</button></div></div>' +
          (Auth.available ? '<div class="card span-2"><h2>' + icon('user') + 'Account</h2>' +
            (Auth.user
              ? '<div class="row gap wrap between"><div class="row gap"><div class="avatar">' + esc(Auth.initials(Auth.user.name)) + '</div><div><strong>' + esc(Auth.user.name) + '</strong><div class="muted small">' + esc(Auth.user.email) + ' · member since ' + fmt.date(Auth.user.createdAt) + '</div></div></div>' +
                '<div class="row gap-s wrap"><button type="button" class="btn ghost" data-signout2>' + icon('exit') + 'Sign out</button><button type="button" class="btn ghost danger-text" data-delacct>' + icon('trash') + 'Delete account</button></div></div>' +
                '<p class="small muted mt">' + icon('cloud', 'sm') + ' Emergency contacts and settings are backed up to your account' + (Store.get('lastSync') ? ' · last synced ' + fmt.ago(Store.get('lastSync')) : '') + '. Alert history and your incident journal stay only on this device.</p>'
              : '<p class="muted">Create a free account to back up your emergency contacts and settings, and restore them on any device. SOS works without an account.</p>' +
                '<div class="row gap-s wrap"><a class="btn primary" href="#/signup?next=settings">' + icon('sparkle') + 'Create account</a><a class="btn ghost" href="#/login?next=settings">' + icon('login') + 'Sign in</a></div>') +
          '</div>' : '') +
          '<div class="form-actions"><button class="btn primary big" type="submit">' + icon('check') + 'Save settings</button></div>' +
        '</form>';
    },
    mount(root, rerender) {
      const form = root.querySelector('[data-settings]');
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const f = new FormData(form);
        Settings.update({
          name: String(f.get('name') || '').trim(),
          medical: String(f.get('medical') || '').trim(),
          includeMedical: !!f.get('includeMedical'),
          countdown: Number(f.get('countdown')),
          autoUpdateMins: Number(f.get('autoUpdateMins')),
          siren: !!f.get('siren'),
          volumeTrigger: !!f.get('volumeTrigger'),
          keyTrigger: !!f.get('keyTrigger'),
          theme: f.get('theme')
        });
        window.App.applyTheme();
        toast('Settings saved.', 'ok');
      });
      const so = root.querySelector('[data-signout2]');
      if (so) so.addEventListener('click', () => window.App.logoutFlow());
      const del = root.querySelector('[data-delacct]');
      if (del) del.addEventListener('click', () => {
        Modal.open('<h2>Delete your account?</h2><p class="muted">This permanently deletes your account and its backup. Data on this device is kept. Enter your password to confirm.</p>' +
          '<form class="form" data-delf><div class="field"><label for="del-pw">Password</label><input id="del-pw" type="password" autocomplete="current-password" required></div>' +
          '<p class="form-err" aria-live="polite"></p><div class="row gap end"><button type="button" class="btn ghost" data-close>Cancel</button><button class="btn danger">' + icon('trash') + 'Delete permanently</button></div></form>',
        (d) => {
          d.querySelector('[data-delf]').addEventListener('submit', async (e) => {
            e.preventDefault();
            try { await Auth.deleteAccount(d.querySelector('#del-pw').value); Modal.close(); toast('Your account has been deleted.'); }
            catch (err) { d.querySelector('.form-err').textContent = err.message; }
          });
        });
      });
      root.querySelector('[data-export]').addEventListener('click', () => {
        const data = { exportedAt: new Date().toISOString(), settings: Settings.get(), contacts: Contacts.all(), alerts: Alerts.all(), incidents: Store.get('incidents', []) };
        download('suraksha-data.json', JSON.stringify(data, null, 2), 'application/json');
      });
      root.querySelector('[data-wipe]').addEventListener('click', async () => {
        if (await Modal.confirm('Delete all data?', 'Removes contacts, alert history, incident journal and settings from this device.', 'Delete everything', true)) {
          Store.clearAll(); window.App.applyTheme(); toast('All data deleted.'); rerender();
        }
      });
    }
  };
})();
