/* ==========================================================================
   Suraksha — application shell: navigation, routing, theme, quick exit
   ========================================================================== */
(function () {
  'use strict';

  const NAV = [
    { group: 'Emergency', items: [
      ['', 'Dashboard', 'home'],
      ['sos', 'Emergency SOS', 'alert'],
      ['contacts', 'Emergency Contacts', 'users'],
      ['location', 'Location Sharing', 'pin'],
      ['alerts', 'Notifications', 'bell']
    ] },
    { group: 'Community', items: [
      ['community', 'Community Stories', 'message'],
      ['crime', 'Crime Awareness', 'chart']
    ] },
    { group: 'Learn & Get Help', items: [
      ['safety', 'Safety Tips', 'shield'],
      ['self-defence', 'Self-Defence', 'gadget'],
      ['laws', 'Women\'s Safety Laws', 'scale'],
      ['complaint', 'Complaint Guide', 'file'],
      ['dv-support', 'Domestic Violence Support', 'heart'],
      ['gadgets', 'Safety Gadgets', 'spray']
    ] },
    { group: '', items: [['settings', 'Settings', 'settings']] }
  ];

  const ROUTES = {
    '': 'dashboard', sos: 'sos', contacts: 'contacts', location: 'location', alerts: 'alerts',
    community: 'community', crime: 'crime', safety: 'safety', 'self-defence': 'self-defence',
    laws: 'laws', complaint: 'complaint', 'dv-support': 'dv-support', gadgets: 'gadgets', settings: 'settings',
    login: 'login', signup: 'signup'
  };
  const AUTH_ROUTES = ['login', 'signup'];

  let cleanup = null;
  let currentRoute = null;

  const App = {
    applyTheme() {
      const t = Settings.get().theme;
      if (t === 'auto') document.documentElement.removeAttribute('data-theme');
      else document.documentElement.setAttribute('data-theme', t);
      const dark = t === 'dark' || (t === 'auto' && window.matchMedia('(prefers-color-scheme: dark)').matches);
      const btn = document.getElementById('theme-btn');
      if (btn) { btn.innerHTML = icon(dark ? 'sun' : 'moon'); btn.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme'); }
    },

    buildNav() {
      document.getElementById('nav').innerHTML = NAV.map((g) =>
        (g.group ? '<p class="nav-group">' + g.group + '</p>' : '<hr class="nav-sep">') +
        g.items.map((i) => '<a class="nav-link" href="#/' + i[0] + '" data-route="' + i[0] + '">' + icon(i[2]) + '<span>' + i[1] + '</span></a>').join('')
      ).join('');
    },

    route() {
      const path = (location.hash.replace(/^#\/?/, '').split('?')[0] || '').toLowerCase();
      const key = Object.prototype.hasOwnProperty.call(ROUTES, path) ? path : '';
      const view = Views[ROUTES[key]];
      const main = document.getElementById('main');

      if (cleanup) { try { cleanup(); } catch (e) { console.error(e); } cleanup = null; }
      const group = (NAV.find((g) => g.items.some((i) => i[0] === key)) || {}).group || 'Suraksha';
      const rerender = () => {
        if (cleanup) { try { cleanup(); } catch (e) { console.error(e); } cleanup = null; }
        main.innerHTML = '<div class="page">' + view.render() + '</div>';
        App.decorate(main.firstElementChild, group);
        if (view.mount) cleanup = view.mount(main.firstElementChild, rerender) || null;
        App.reveal(main.firstElementChild);
      };
      rerender();

      document.title = view.title + ' · Suraksha';
      document.getElementById('page-title').textContent = view.title;
      document.querySelectorAll('.nav-link').forEach((a) => a.classList.toggle('active', a.dataset.route === key));
      document.getElementById('fab-sos').hidden = key === 'sos';
      document.body.classList.toggle('auth-mode', AUTH_ROUTES.includes(key));
      document.body.classList.remove('nav-open');
      if (currentRoute !== key) { window.scrollTo(0, 0); main.focus({ preventScroll: true }); }
      currentRoute = key;
    },

    /* Page heading: section label above, italic accent on the last word */
    decorate(page, group) {
      const h = page.querySelector('.page-head h1');
      if (!h || h.querySelector('em')) return;
      const words = h.textContent.trim().split(' ');
      const last = words.pop();
      h.innerHTML = (words.length ? esc(words.join(' ')) + ' ' : '') + '<em>' + esc(last) + '</em>';
      h.insertAdjacentHTML('beforebegin', '<span class="eyebrow-chip">' + esc(group) + '</span>');
    },

    /* Fade-up reveal as content scrolls into view */
    reveal(page) {
      const els = page.querySelectorAll('.card, .tile, .module, .stage, .principle, .helpline, .process li, .acc, .section-head, .page-head');
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduce || !('IntersectionObserver' in window)) return;
      if (App.io) App.io.disconnect();
      App.io = new IntersectionObserver((entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) { en.target.classList.add('in'); App.io.unobserve(en.target); }
        });
      }, { rootMargin: '0px 0px -40px 0px', threshold: 0.05 });
      let row = 0, lastTop = null;
      els.forEach((el) => {
        const top = Math.round(el.getBoundingClientRect().top);
        row = top === lastTop ? row + 1 : 0;
        lastTop = top;
        el.style.setProperty('--d', Math.min(row, 5) * 70 + 'ms');
        el.classList.add('reveal');
        App.io.observe(el);
      });
    },

    /* Sidebar user card + top-bar account button */
    renderAuthUI() {
      const box = document.getElementById('user-box');
      const top = document.getElementById('top-auth');
      const u = Auth.user;
      if (!Auth.available) { box.innerHTML = ''; top.innerHTML = ''; return; }
      if (u) {
        box.innerHTML = '<div class="user-card"><a class="avatar" href="#/settings" aria-label="Account settings">' + esc(Auth.initials(u.name)) + '</a>' +
          '<div class="grow"><strong>' + esc(u.name) + '</strong><small>' + icon('cloud', 'sm') + 'Backed up</small></div>' +
          '<button class="icon-btn" data-signout aria-label="Sign out" title="Sign out">' + icon('exit') + '</button></div>';
        top.innerHTML = '<a class="user-chip" href="#/settings" title="' + esc(u.email) + '"><span class="avatar sm">' + esc(Auth.initials(u.name)) + '</span><span class="hide-xs">' + esc(u.name.split(' ')[0]) + '</span></a>';
        box.querySelector('[data-signout]').addEventListener('click', App.logoutFlow);
      } else {
        box.innerHTML = '<div class="user-card cta"><p><b>Back up your contacts</b><small>Free account · works on every device</small></p>' +
          '<div class="row gap-s"><a class="btn primary sm grow" href="#/signup">Sign up</a><a class="btn ghost sm grow" href="#/login">Sign in</a></div></div>';
        top.innerHTML = '<a class="btn sm primary" href="#/login">' + icon('login') + '<span class="hide-xs">Sign in</span></a>';
      }
    },

    logoutFlow() {
      Modal.open(
        '<h2>Sign out?</h2><p class="muted">Your contacts and settings stay backed up in your account. On a shared phone, also remove them from this device.</p>' +
        '<div class="stack gap"><button class="btn primary block" data-out>' + icon('exit') + 'Sign out</button>' +
        '<button class="btn ghost block danger-text" data-out-clear>' + icon('trash') + 'Sign out &amp; remove my data from this device</button>' +
        '<button class="btn ghost block" data-close>Cancel</button></div>',
        (d) => {
          d.querySelector('[data-out]').onclick = async () => { Modal.close(); await Auth.logout(false); toast('Signed out.'); location.hash = '#/'; };
          d.querySelector('[data-out-clear]').onclick = async () => { Modal.close(); await Auth.logout(true); App.applyTheme(); toast('Signed out and removed data from this device.'); location.hash = '#/'; };
        }
      );
    },

    updateEmergencyBar() {
      const bar = document.getElementById('emergency-bar');
      bar.hidden = !SOS.active;
      document.body.classList.toggle('sos-on', SOS.active);
    },

    quickExit() {
      try { document.getElementById('main').innerHTML = ''; } catch (e) { /* ignore */ }
      location.replace('https://www.google.com/search?q=weather+today');
    },

    async init() {
      document.querySelectorAll('[data-icon]').forEach((el) => { el.insertAdjacentHTML('afterbegin', icon(el.dataset.icon)); });
      App.applyTheme();
      App.buildNav();

      document.getElementById('menu-btn').addEventListener('click', () => document.body.classList.toggle('nav-open'));
      document.getElementById('scrim').addEventListener('click', () => document.body.classList.remove('nav-open'));
      document.getElementById('theme-btn').addEventListener('click', () => {
        const dark = document.documentElement.getAttribute('data-theme') === 'dark' ||
          (!document.documentElement.getAttribute('data-theme') && window.matchMedia('(prefers-color-scheme: dark)').matches);
        Settings.update({ theme: dark ? 'light' : 'dark' });
        App.applyTheme();
        if (['crime', 'location', 'sos'].includes(currentRoute)) App.route(); // redraw charts & map tiles for the new theme
      });
      window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', App.applyTheme);
      document.getElementById('exit-btn').addEventListener('click', App.quickExit);
      document.getElementById('fab-sos').addEventListener('click', () => SOS.request('button'));

      // Quick exit: press Escape twice quickly (when no dialog/countdown is open)
      let lastEsc = 0;
      document.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape' || SOS.countingDown || document.getElementById('modal').open) return;
        const now = Date.now();
        if (now - lastEsc < 600) App.quickExit();
        lastEsc = now;
      });

      // Spotlight: a soft glow follows the pointer across cards
      document.addEventListener('pointermove', (e) => {
        const el = e.target.closest && e.target.closest('.card, .tile, .module, .stage, .principle, .helpline');
        if (!el) return;
        const r = el.getBoundingClientRect();
        el.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        el.style.setProperty('--my', (e.clientY - r.top) + 'px');
      }, { passive: true });

      document.getElementById('modal').addEventListener('click', (e) => { if (e.target.id === 'modal') Modal.close(); });
      document.getElementById('modal').addEventListener('close', () => { document.getElementById('modal').innerHTML = ''; });

      await Api.init();
      await Auth.init();
      App.renderAuthUI();
      document.addEventListener('auth:change', () => {
        App.renderAuthUI();
        App.applyTheme();
        if (['', 'settings', 'contacts', 'community', 'login', 'signup'].includes(currentRoute)) App.route();
      });
      SOS.on(App.updateEmergencyBar);
      SOS.init();
      App.updateEmergencyBar();

      window.addEventListener('hashchange', App.route);
      App.route();

      if (location.protocol === 'file:') {
        console.info('Suraksha: running from file:// — community stories are stored locally. Run "python server.py" for the full experience.');
      }
    }
  };

  window.App = App;
  document.addEventListener('DOMContentLoaded', App.init);
})();
