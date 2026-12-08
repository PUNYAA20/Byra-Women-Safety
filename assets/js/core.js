/* ==========================================================================
   Suraksha — core utilities: storage, API, icons, UI helpers, geolocation,
   messaging links, alert log, siren and maps.
   ========================================================================== */
(function () {
  'use strict';

  /* ---------- HTML escaping ---------- */
  const esc = (s) => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

  /* ---------- Local storage (per device) ---------- */
  const PREFIX = 'suraksha:';
  const Store = {
    get(key, fallback) {
      try {
        const v = localStorage.getItem(PREFIX + key);
        return v == null ? fallback : JSON.parse(v);
      } catch (e) { return fallback; }
    },
    set(key, val) {
      try { localStorage.setItem(PREFIX + key, JSON.stringify(val)); } catch (e) { /* storage unavailable */ }
    },
    remove(key) { try { localStorage.removeItem(PREFIX + key); } catch (e) { /* ignore */ } },
    clearAll() {
      try {
        Object.keys(localStorage).filter((k) => k.startsWith(PREFIX)).forEach((k) => localStorage.removeItem(k));
      } catch (e) { /* ignore */ }
    }
  };

  const DEFAULT_SETTINGS = {
    name: '',
    medical: '',
    includeMedical: false,
    countdown: 5,
    siren: false,
    volumeTrigger: true,
    keyTrigger: true,
    autoUpdateMins: 5,
    theme: 'dark'
  };
  const Settings = {
    get() { return Object.assign({}, DEFAULT_SETTINGS, Store.get('settings', {})); },
    update(patch) {
      const s = Object.assign(this.get(), patch);
      Store.set('settings', s);
      document.dispatchEvent(new CustomEvent('settings:change'));
      return s;
    }
  };

  /* ---------- Backend API (optional — falls back to local storage) ---------- */
  const Api = {
    online: false,
    sms: false,
    async init() {
      if (location.protocol === 'file:') return;
      try {
        const r = await fetch('api/config', { cache: 'no-store' });
        if (!r.ok) return;
        const cfg = await r.json();
        this.online = true;
        this.sms = !!cfg.sms;
        this.accounts = !!cfg.accounts;
      } catch (e) { /* static hosting — no backend */ }
    },
    async req(method, path, body) {
      const send = method !== 'GET';
      const r = await fetch('api/' + path, {
        method,
        credentials: 'same-origin',
        headers: send ? { 'Content-Type': 'application/json' } : undefined,
        body: send ? JSON.stringify(body || {}) : undefined
      });
      let data = null;
      try { data = await r.json(); } catch (e) { /* empty */ }
      if (!r.ok) {
        const err = new Error((data && data.error) || ('Request failed (' + r.status + ')'));
        err.status = r.status;
        err.field = data && data.field;
        throw err;
      }
      return data;
    }
  };

  /* ---------- Accounts (optional — SOS never requires sign-in) ----------
     Signed-in users get their emergency contacts and settings backed up to
     the server and restored on any device. Alerts and the incident journal
     stay on the device only. */
  const Auth = {
    user: null,
    pushTimer: null,
    get available() { return Api.online && Api.accounts; },
    emit() { document.dispatchEvent(new CustomEvent('auth:change')); },
    async init() {
      if (!this.available) return;
      try { this.user = (await Api.req('GET', 'auth/me')).user; } catch (e) { this.user = null; }
      if (this.user) await this.pull();
      this.emit();
    },
    async signup(name, email, password) {
      this.user = (await Api.req('POST', 'auth/signup', { name, email, password })).user;
      if (!Settings.get().name) Store.set('settings', Object.assign(Settings.get(), { name }));
      await this.pull();
      this.emit();
      return this.user;
    },
    async login(email, password, remember) {
      this.user = (await Api.req('POST', 'auth/login', { email, password, remember })).user;
      await this.pull();
      this.emit();
      return this.user;
    },
    async logout(clearDevice) {
      try { await Api.req('POST', 'auth/logout'); } catch (e) { /* signed out locally anyway */ }
      this.user = null;
      if (clearDevice) Store.clearAll();
      this.emit();
    },
    async deleteAccount(password) {
      await Api.req('POST', 'auth/delete', { password });
      this.user = null;
      this.emit();
    },
    /* Merge server backup with this device: contacts are unioned by phone
       number so an emergency contact is never lost; server settings win. */
    async pull() {
      let data = {};
      try { data = (await Api.req('GET', 'me/data')).data || {}; } catch (e) { return; }
      const seen = new Map();
      (data.contacts || []).concat(Contacts.all()).forEach((c) => {
        const k = Msg.clean(c.phone);
        if (k && !seen.has(k)) seen.set(k, Object.assign({}, c, { id: c.id || uid() }));
      });
      const merged = Array.from(seen.values());
      let primarySeen = false;
      merged.forEach((c) => { if (c.primary && !primarySeen) primarySeen = true; else c.primary = false; });
      Store.set('contacts', merged);
      const settings = Object.assign(Settings.get(), data.settings || {});
      if (!settings.name && this.user) settings.name = this.user.name;
      Store.set('settings', settings);
      document.dispatchEvent(new CustomEvent('contacts:change'));
      await this.push();
    },
    async push() {
      if (!this.user) return;
      try {
        await Api.req('PUT', 'me/data', { contacts: Contacts.all(), settings: Settings.get() });
        Store.set('lastSync', Date.now());
      } catch (e) {
        if (e.status === 401) { this.user = null; this.emit(); }
      }
    },
    schedulePush() {
      if (!this.user) return;
      clearTimeout(this.pushTimer);
      this.pushTimer = setTimeout(() => this.push(), 800);
    },
    initials(name) {
      return String(name || '?').trim().split(/\s+/).slice(0, 2).map((w) => w.charAt(0).toUpperCase()).join('') || '?';
    }
  };
  document.addEventListener('contacts:change', () => Auth.schedulePush());
  document.addEventListener('settings:change', () => Auth.schedulePush());

  /* ---------- Icons (inline SVG, stroke-based) ---------- */
  const P = {
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    alert: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/>',
    bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
    message: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    chart: '<path d="M3 3v18h18"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>',
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V2H6.5A2.5 2.5 0 0 0 4 4.5v15z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/>',
    scale: '<path d="M12 3v18"/><path d="M5 7h14"/><path d="M5 7l-3 7a3 3 0 0 0 6 0z"/><path d="M19 7l-3 7a3 3 0 0 0 6 0z"/><path d="M8 21h8"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M16 13H8"/><path d="M16 17H8"/>',
    gadget: '<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/>',
    home: '<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/>',
    heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z"/>',
    settings: '<path d="M4 21v-7"/><path d="M4 10V3"/><path d="M12 21v-9"/><path d="M12 8V3"/><path d="M20 21v-5"/><path d="M20 12V3"/><path d="M1 14h6"/><path d="M9 8h6"/><path d="M17 16h6"/>',
    phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/>',
    menu: '<path d="M4 6h16"/><path d="M4 12h16"/><path d="M4 18h16"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    plus: '<path d="M12 5v14"/><path d="M5 12h14"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    edit: '<path d="M17 3a2.8 2.8 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5z"/>',
    trash: '<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
    share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4"/><path d="m15.4 6.5-6.8 4"/>',
    star: '<path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/>',
    flag: '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><path d="M4 22v-7"/>',
    exit: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
    nav: '<path d="m3 11 19-9-9 19-2-8z"/>',
    clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    volume: '<path d="M11 5 6 9H2v6h4l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a10 10 0 0 1 0 14"/>',
    mute: '<path d="M11 5 6 9H2v6h4l5 4z"/><path d="m22 9-6 6"/><path d="m16 9 6 6"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
    chevron: '<path d="m9 18 6-6-6-6"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/>',
    lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.9 4.9 1.4 1.4"/><path d="m17.7 17.7 1.4 1.4"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.3 17.7-1.4 1.4"/><path d="m19.1 4.9-1.4 1.4"/>',
    moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9z"/>',
    spray: '<rect x="7" y="9" width="8" height="13" rx="2"/><path d="M9 9V6h4v3"/><path d="M13 4h2"/><path d="M18 3v.01"/><path d="M20 5v.01"/><path d="M18 7v.01"/>',
    send: '<path d="m22 2-7 20-4-9-9-4z"/><path d="M22 2 11 13"/>',
    refresh: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1"/>',
    mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>',
    eyeOff: '<path d="M9.9 4.2A10 10 0 0 1 12 4c6.4 0 10 8 10 8a17 17 0 0 1-2.2 3.2"/><path d="M6.6 6.6A17 17 0 0 0 2 12s3.6 8 10 8a9.7 9.7 0 0 0 5.4-1.6"/><path d="M14.1 14.1a3 3 0 1 1-4.2-4.2"/><path d="m2 2 20 20"/>',
    login: '<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><path d="m10 17 5-5-5-5"/><path d="M15 12H3"/>',
    cloud: '<path d="M17.5 19H9a7 7 0 1 1 6.7-9h1.8a4.5 4.5 0 1 1 0 9z"/>',
    sparkle: '<path d="M12 3l1.9 5.8L20 10l-6.1 1.2L12 17l-1.9-5.8L4 10l6.1-1.2z"/><path d="M19 17l.7 2.3L22 20l-2.3.7L19 23l-.7-2.3L16 20l2.3-.7z"/>',
    external: '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>'
  };
  const icon = (name, cls) =>
    '<svg class="ic ' + (cls || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (P[name] || P.info) + '</svg>';

  /* ---------- Toasts ---------- */
  function toast(msg, type) {
    const wrap = document.getElementById('toasts');
    if (!wrap) return;
    const el = document.createElement('div');
    el.className = 'toast ' + (type || '');
    el.setAttribute('role', 'status');
    el.textContent = msg;
    wrap.appendChild(el);
    setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 300); }, 3600);
  }

  /* ---------- Modal (native <dialog>) ---------- */
  const Modal = {
    open(html, onMount) {
      const d = document.getElementById('modal');
      d.innerHTML = '<div class="modal-body">' + html + '</div>';
      if (typeof d.showModal === 'function') d.showModal(); else d.setAttribute('open', '');
      d.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => Modal.close()));
      if (onMount) onMount(d);
    },
    close() {
      const d = document.getElementById('modal');
      if (typeof d.close === 'function') d.close(); else d.removeAttribute('open');
      d.innerHTML = '';
    },
    confirm(title, text, okLabel, danger) {
      return new Promise((resolve) => {
        Modal.open(
          '<h2>' + esc(title) + '</h2><p class="muted">' + esc(text) + '</p>' +
          '<div class="row end gap"><button class="btn ghost" data-act="no">Cancel</button>' +
          '<button class="btn ' + (danger ? 'danger' : 'primary') + '" data-act="yes">' + esc(okLabel || 'OK') + '</button></div>',
          (d) => {
            d.querySelector('[data-act=no]').onclick = () => { Modal.close(); resolve(false); };
            d.querySelector('[data-act=yes]').onclick = () => { Modal.close(); resolve(true); };
          }
        );
      });
    }
  };

  /* ---------- Formatting ---------- */
  const fmt = {
    time(ts) { return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); },
    dateTime(ts) { return new Date(ts).toLocaleString([], { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }); },
    date(ts) { return new Date(ts).toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' }); },
    ago(ts) {
      const s = Math.round((Date.now() - ts) / 1000);
      if (s < 60) return s + 's ago';
      const m = Math.round(s / 60);
      if (m < 60) return m + ' min ago';
      const h = Math.round(m / 60);
      if (h < 24) return h + ' h ago';
      return fmt.date(ts);
    },
    num(n) { return Number(n).toLocaleString('en-IN'); }
  };

  /* ---------- Geolocation ---------- */
  const Geo = {
    supported: 'geolocation' in navigator,
    toPoint(p) {
      return { lat: +p.coords.latitude.toFixed(6), lng: +p.coords.longitude.toFixed(6), accuracy: Math.round(p.coords.accuracy), time: p.timestamp || Date.now() };
    },
    get(timeout) {
      return new Promise((resolve, reject) => {
        if (!Geo.supported) return reject(new Error('Location is not supported on this device.'));
        navigator.geolocation.getCurrentPosition(
          (p) => { const pt = Geo.toPoint(p); Store.set('lastLocation', pt); resolve(pt); },
          (err) => reject(new Error(Geo.errorText(err))),
          { enableHighAccuracy: true, timeout: timeout || 12000, maximumAge: 15000 }
        );
      });
    },
    watch(onPoint, onError) {
      if (!Geo.supported) return null;
      return navigator.geolocation.watchPosition(
        (p) => { const pt = Geo.toPoint(p); Store.set('lastLocation', pt); onPoint(pt); },
        (err) => onError && onError(new Error(Geo.errorText(err))),
        { enableHighAccuracy: true, maximumAge: 10000, timeout: 20000 }
      );
    },
    clear(id) { if (id != null && Geo.supported) navigator.geolocation.clearWatch(id); },
    errorText(err) {
      if (!err) return 'Unable to get location.';
      if (err.code === 1) return 'Location permission was denied. Enable it in your browser settings.';
      if (err.code === 2) return 'Location unavailable — check GPS / network.';
      if (err.code === 3) return 'Location request timed out.';
      return err.message || 'Unable to get location.';
    },
    async permission() {
      try {
        if (!navigator.permissions) return 'unknown';
        const r = await navigator.permissions.query({ name: 'geolocation' });
        return r.state;
      } catch (e) { return 'unknown'; }
    },
    mapsLink(pt) { return 'https://maps.google.com/?q=' + pt.lat + ',' + pt.lng; },
    last() { return Store.get('lastLocation', null); }
  };

  /* ---------- Messaging links (SMS / WhatsApp / call) ---------- */
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const Msg = {
    clean(phone) {
      let p = String(phone || '').replace(/[^\d+]/g, '');
      if (/^0\d{10}$/.test(p)) p = p.slice(1);
      return p;
    },
    /* International format; assumes India (+91) for bare 10-digit numbers */
    intl(phone) {
      const p = Msg.clean(phone);
      if (p.startsWith('+')) return p;
      if (/^\d{10}$/.test(p)) return '+91' + p;
      if (/^91\d{10}$/.test(p)) return '+' + p;
      return '+' + p;
    },
    valid(phone) { return /^\+?\d{8,15}$/.test(Msg.clean(phone)); },
    sms(phones, body) {
      const list = (Array.isArray(phones) ? phones : [phones]).map(Msg.clean).filter(Boolean);
      const b = encodeURIComponent(body || '');
      if (isIOS) {
        if (list.length > 1) return 'sms:/open?addresses=' + list.join(',') + '&body=' + b;
        return 'sms:' + (list[0] || '') + '&body=' + b;
      }
      return 'sms:' + list.join(',') + '?body=' + b;
    },
    whatsapp(phone, body) { return 'https://wa.me/' + Msg.intl(phone).replace('+', '') + '?text=' + encodeURIComponent(body || ''); },
    tel(phone) { return 'tel:' + Msg.clean(phone); },
    async share(title, text) {
      if (navigator.share) {
        try { await navigator.share({ title, text }); return true; } catch (e) { return false; }
      }
      try { await navigator.clipboard.writeText(text); toast('Message copied — paste it into any app.'); return true; } catch (e) { return false; }
    }
  };

  /* ---------- Contacts ---------- */
  const Contacts = {
    all() { return Store.get('contacts', []); },
    save(list) { Store.set('contacts', list); document.dispatchEvent(new CustomEvent('contacts:change')); },
    upsert(c) {
      const list = Contacts.all();
      if (c.primary) list.forEach((x) => { x.primary = false; });
      const i = c.id ? list.findIndex((x) => x.id === c.id) : -1;
      if (i >= 0) list[i] = c; else list.push(Object.assign({}, c, { id: uid() }));
      Contacts.save(list);
    },
    remove(id) { Contacts.save(Contacts.all().filter((c) => c.id !== id)); },
    sorted() { return Contacts.all().slice().sort((a, b) => (b.primary ? 1 : 0) - (a.primary ? 1 : 0) || a.name.localeCompare(b.name)); }
  };

  /* ---------- Alert / notification log ---------- */
  const Alerts = {
    all() { return Store.get('alerts', []); },
    add(entry) {
      const e = Object.assign({ id: uid(), time: Date.now() }, entry);
      const list = Alerts.all();
      list.unshift(e);
      Store.set('alerts', list.slice(0, 200));
      document.dispatchEvent(new CustomEvent('alerts:change'));
      return e;
    },
    update(id, patch) {
      const list = Alerts.all();
      const e = list.find((x) => x.id === id);
      if (e) Object.assign(e, patch);
      Store.set('alerts', list);
      document.dispatchEvent(new CustomEvent('alerts:change'));
    },
    clear() { Store.set('alerts', []); document.dispatchEvent(new CustomEvent('alerts:change')); }
  };

  /* ---------- Browser notifications (local confirmation) ---------- */
  const Notify = {
    async ask() {
      if (!('Notification' in window)) return 'unsupported';
      if (Notification.permission === 'default') return Notification.requestPermission();
      return Notification.permission;
    },
    show(title, body) {
      try {
        if ('Notification' in window && Notification.permission === 'granted') {
          new Notification(title, { body, tag: 'suraksha', requireInteraction: false });
        }
      } catch (e) { /* some mobile browsers only allow SW notifications */ }
    }
  };

  /* ---------- Siren (Web Audio) ---------- */
  const Siren = {
    ctx: null, osc: null, gain: null, timer: null, on: false,
    start() {
      if (this.on) return;
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = this.ctx || new AC();
        if (this.ctx.state === 'suspended') this.ctx.resume();
        this.osc = this.ctx.createOscillator();
        this.gain = this.ctx.createGain();
        this.osc.type = 'sawtooth';
        this.gain.gain.value = 0.25;
        this.osc.connect(this.gain).connect(this.ctx.destination);
        this.osc.start();
        let up = true;
        const sweep = () => {
          const t = this.ctx.currentTime;
          this.osc.frequency.cancelScheduledValues(t);
          this.osc.frequency.setValueAtTime(up ? 650 : 1450, t);
          this.osc.frequency.linearRampToValueAtTime(up ? 1450 : 650, t + 0.45);
          up = !up;
        };
        sweep();
        this.timer = setInterval(sweep, 450);
        this.on = true;
        if (navigator.vibrate) navigator.vibrate([400, 200, 400, 200, 400]);
      } catch (e) { toast('Unable to play the alarm sound on this device.', 'warn'); }
      document.dispatchEvent(new CustomEvent('siren:change'));
    },
    stop() {
      clearInterval(this.timer);
      try { if (this.osc) this.osc.stop(); } catch (e) { /* already stopped */ }
      this.osc = null;
      this.on = false;
      document.dispatchEvent(new CustomEvent('siren:change'));
    },
    toggle() { this.on ? this.stop() : this.start(); }
  };

  /* ---------- Maps (Leaflet, optional) ---------- */
  const MapUtil = {
    available() { return typeof window.L !== 'undefined'; },
    isDark() {
      const t = document.documentElement.getAttribute('data-theme');
      return t ? t === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
    },
    /* OpenStreetMap tiles (tinted to the theme in CSS). OSM's tile policy
       requires the site's origin as Referer, which browsers don't send for
       file:// pages — there, and if OSM fails, use Esri's free street map. */
    tiles(map) {
      const L = window.L;
      const esri = () => L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', {
        maxZoom: 19, attribution: 'Tiles &copy; Esri &mdash; Esri, HERE, Garmin, &copy; OpenStreetMap contributors'
      }).addTo(map);
      if (location.protocol === 'file:') { esri(); return; }
      const osm = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19, referrerPolicy: 'strict-origin-when-cross-origin',
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors'
      }).addTo(map);
      let errors = 0;
      osm.on('tileerror', () => { if (++errors === 4) { map.removeLayer(osm); esri(); } });
    },
    point(el, pt) {
      if (!el) return null;
      if (!MapUtil.available()) {
        el.innerHTML = '<div class="map-fallback">' + icon('pin') + '<span>Map unavailable offline.</span><a href="' + Geo.mapsLink(pt) + '" target="_blank" rel="noopener">Open in Google Maps</a></div>';
        return null;
      }
      const map = window.L.map(el, { zoomControl: true, attributionControl: true }).setView([pt.lat, pt.lng], 16);
      MapUtil.tiles(map);
      const marker = window.L.circleMarker([pt.lat, pt.lng], { radius: 9, color: '#f4e8cf', weight: 3, fillColor: '#c9302c', fillOpacity: 1 }).addTo(map);
      const circle = window.L.circle([pt.lat, pt.lng], { radius: pt.accuracy || 30, color: '#c9302c', weight: 1, fillOpacity: 0.12 }).addTo(map);
      setTimeout(() => map.invalidateSize(), 60);
      return {
        map,
        move(p) {
          marker.setLatLng([p.lat, p.lng]);
          circle.setLatLng([p.lat, p.lng]).setRadius(p.accuracy || 30);
          map.panTo([p.lat, p.lng]);
        },
        destroy() { map.remove(); }
      };
    }
  };

  /* ---------- Download helper ---------- */
  function download(filename, text, type) {
    const blob = new Blob([text], { type: type || 'text/plain;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  Object.assign(window, { esc, uid, Store, Settings, Api, Auth, icon, toast, Modal, fmt, Geo, Msg, Contacts, Alerts, Notify, Siren, MapUtil, download, isIOS });
})();
