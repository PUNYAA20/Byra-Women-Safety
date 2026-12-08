/* ==========================================================================
   Suraksha — Sign in & Create account
   Accounts are optional: SOS and every safety feature work without one.
   ========================================================================== */
(function () {
  'use strict';
  const Views = (window.Views = window.Views || {});

  const nextRoute = () => {
    const m = location.hash.match(/[?&]next=([a-z-]*)/);
    return '#/' + (m ? m[1] : '');
  };

  /* Left-hand showcase panel */
  function visual(mode) {
    return '<aside class="auth-visual" aria-hidden="true">' +
      '<a class="brand light" href="#/" tabindex="-1"><span class="brand-mark">' + icon('shield') + '</span><span class="brand-text"><strong>Suraksha</strong><small>Safety &amp; Empowerment</small></span></a>' +
      '<div class="auth-orb"><div class="orb-halo"></div><span class="ripple"></span><span class="ripple r2"></span><span class="ripple r3"></span><div class="sos-btn deco"><span>SOS</span></div></div>' +
      '<h2 class="display">' + (mode === 'login' ? 'Welcome back.<br>You\'re <em>never alone.</em>' : 'Your safety,<br><em>always with you.</em>') + '</h2>' +
      '<ul class="auth-perks">' +
        '<li>' + icon('cloud') + '<span><b>Back up your trusted contacts</b>Never lose your emergency network</span></li>' +
        '<li>' + icon('refresh') + '<span><b>Same SOS on every device</b>Sign in on a new phone and you\'re ready</span></li>' +
        '<li>' + icon('message') + '<span><b>Share your story</b>Post to the community, anonymously if you like</span></li>' +
        '<li>' + icon('lock') + '<span><b>Private by design</b>Passwords are hashed; your journal never leaves your device</span></li>' +
      '</ul>' +
    '</aside>';
  }

  function passwordField(id, label, autocomplete, extra) {
    return '<div class="field"><label for="' + id + '">' + label + '</label>' +
      '<div class="input-icon">' + icon('lock') + '<input id="' + id + '" name="' + id.replace(/^a-/, '') + '" type="password" autocomplete="' + autocomplete + '" required maxlength="128" placeholder="••••••••">' +
      '<button type="button" class="pw-toggle" data-pw="' + id + '" aria-label="Show password">' + icon('eye') + '</button></div>' + (extra || '') + '</div>';
  }

  function shell(mode, inner) {
    return '<div class="auth">' + visual(mode) +
      '<section class="auth-panel"><div class="auth-card">' +
        '<div class="auth-tabs" role="tablist">' +
          '<a role="tab" href="#/login' + location.hash.replace(/^#\/(login|signup)/, '') + '" class="' + (mode === 'login' ? 'active' : '') + '" aria-selected="' + (mode === 'login') + '">Sign in</a>' +
          '<a role="tab" href="#/signup' + location.hash.replace(/^#\/(login|signup)/, '') + '" class="' + (mode === 'signup' ? 'active' : '') + '" aria-selected="' + (mode === 'signup') + '">Create account</a>' +
          '<span class="auth-tab-glider ' + mode + '"></span>' +
        '</div>' + inner +
        '<div class="auth-sos"><span>' + icon('alert', 'sm') + 'In danger right now?</span><a href="tel:112">Call 112</a><a href="#/sos">Open SOS</a></div>' +
      '</div>' +
      '<a class="auth-skip" href="#/">Continue without an account ' + icon('chevron', 'sm') + '</a>' +
      '</section></div>';
  }

  function unavailable() {
    return '<div class="note warn">' + icon('info') + '<div><strong>Accounts need the Suraksha server.</strong> Start it with <code>python server.py</code> and open <code>http://localhost:8000</code>. All safety features still work without an account.</div></div>';
  }

  function signedIn() {
    const u = Auth.user;
    return '<div class="auth-signed"><div class="avatar xl">' + esc(Auth.initials(u.name)) + '</div>' +
      '<h1>You\'re <em>signed in</em></h1><p class="muted">as <strong>' + esc(u.name) + '</strong> · ' + esc(u.email) + '</p>' +
      '<div class="stack gap-s"><a class="btn primary big block" href="#/">' + icon('home') + 'Go to dashboard</a><button class="btn ghost block" data-logout>' + icon('exit') + 'Sign out</button></div></div>';
  }

  function bindCommon(root) {
    root.querySelectorAll('[data-pw]').forEach((b) => b.addEventListener('click', () => {
      const input = root.querySelector('#' + b.dataset.pw);
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      b.innerHTML = icon(show ? 'eyeOff' : 'eye');
      b.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
    }));
    const lo = root.querySelector('[data-logout]');
    if (lo) lo.addEventListener('click', () => window.App.logoutFlow());
  }

  function setBusy(form, busy, label) {
    const btn = form.querySelector('[type=submit]');
    btn.disabled = busy;
    btn.classList.toggle('loading', busy);
    if (label) btn.querySelector('.lbl-txt').textContent = label;
  }

  function fieldError(form, name, msg) {
    form.querySelectorAll('.field.invalid').forEach((f) => f.classList.remove('invalid'));
    const err = form.querySelector('.form-err');
    err.textContent = msg || '';
    if (name) {
      const input = form.querySelector('[name=' + name + ']');
      if (input) { input.closest('.field').classList.add('invalid'); input.focus(); }
    }
  }

  /* ======================================================================
     SIGN IN
     ====================================================================== */
  Views.login = {
    title: 'Sign in',
    render() {
      let inner;
      if (!Auth.available) inner = '<h1 class="auth-title">Welcome <em>back</em></h1>' + unavailable();
      else if (Auth.user) inner = signedIn();
      else inner = '' +
        '<h1 class="auth-title">Welcome <em>back</em></h1>' +
        '<p class="muted">Sign in to restore your emergency contacts and settings.</p>' +
        '<form class="form" data-login novalidate>' +
          '<div class="field"><label for="a-email">Email</label><div class="input-icon">' + icon('mail') + '<input id="a-email" name="email" type="email" autocomplete="email" required maxlength="254" placeholder="you@example.com"></div></div>' +
          passwordField('a-password', 'Password', 'current-password') +
          '<label class="check"><input type="checkbox" name="remember" checked> Keep me signed in for 30 days</label>' +
          '<p class="form-err" aria-live="polite"></p>' +
          '<button class="btn primary big block" type="submit">' + icon('login') + '<span class="lbl-txt">Sign in</span></button>' +
        '</form>' +
        '<p class="auth-alt">New to Suraksha? <a href="#/signup' + location.hash.replace(/^#\/login/, '') + '">Create a free account</a></p>';
      return shell('login', inner);
    },
    mount(root) {
      bindCommon(root);
      const form = root.querySelector('[data-login]');
      if (!form) return;
      const $ = (n) => form.querySelector('[name="' + n + '"]');
      setTimeout(() => $('email').focus(), 50);
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = $('email').value.trim();
        const password = $('password').value;
        if (!email) return fieldError(form, 'email', 'Please enter your email.');
        if (!password) return fieldError(form, 'password', 'Please enter your password.');
        fieldError(form, null, '');
        setBusy(form, true, 'Signing in…');
        try {
          const u = await Auth.login(email, password, $('remember').checked);
          toast('Welcome back, ' + u.name.split(' ')[0] + '!', 'ok');
          location.hash = nextRoute();
        } catch (err) {
          setBusy(form, false, 'Sign in');
          fieldError(form, err.status === 401 ? 'password' : null, err.message);
          form.classList.remove('shake'); void form.offsetWidth; form.classList.add('shake');
        }
      });
    }
  };

  /* ======================================================================
     CREATE ACCOUNT
     ====================================================================== */
  function strength(pw) {
    let s = 0;
    if (pw.length >= 8) s++;
    if (pw.length >= 12) s++;
    if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) s++;
    if (/\d/.test(pw)) s++;
    if (/[^A-Za-z0-9]/.test(pw)) s++;
    return Math.min(4, Math.max(pw ? 1 : 0, s - (pw.length < 8 ? 1 : 0)));
  }
  const STRENGTH = ['', 'Weak', 'Fair', 'Good', 'Strong'];

  Views.signup = {
    title: 'Create account',
    render() {
      let inner;
      if (!Auth.available) inner = '<h1 class="auth-title">Create your <em>account</em></h1>' + unavailable();
      else if (Auth.user) inner = signedIn();
      else inner = '' +
        '<h1 class="auth-title">Create your <em>account</em></h1>' +
        '<p class="muted">Free, private, and takes under a minute.</p>' +
        '<form class="form" data-signup novalidate>' +
          '<div class="field"><label for="a-name">Full name</label><div class="input-icon">' + icon('user') + '<input id="a-name" name="name" autocomplete="name" required maxlength="60" placeholder="e.g. Ananya Rao"></div></div>' +
          '<div class="field"><label for="a-email">Email</label><div class="input-icon">' + icon('mail') + '<input id="a-email" name="email" type="email" autocomplete="email" required maxlength="254" placeholder="you@example.com"></div></div>' +
          passwordField('a-password', 'Password', 'new-password',
            '<div class="pw-meter" data-meter="0"><span></span><span></span><span></span><span></span></div>' +
            '<ul class="pw-rules"><li data-rule="len">8+ characters</li><li data-rule="letter">A letter</li><li data-rule="num">A number</li></ul>') +
          passwordField('a-confirm', 'Confirm password', 'new-password') +
          '<label class="check"><input type="checkbox" name="agree"> I understand Suraksha helps me reach my contacts and that in an emergency I should also call 112.</label>' +
          '<p class="form-err" aria-live="polite"></p>' +
          '<button class="btn primary big block" type="submit">' + icon('sparkle') + '<span class="lbl-txt">Create account</span></button>' +
        '</form>' +
        '<p class="auth-alt">Already have an account? <a href="#/login' + location.hash.replace(/^#\/signup/, '') + '">Sign in</a></p>';
      return shell('signup', inner);
    },
    mount(root) {
      bindCommon(root);
      const form = root.querySelector('[data-signup]');
      if (!form) return;
      const $ = (n) => form.querySelector('[name="' + n + '"]');
      setTimeout(() => $('name').focus(), 50);
      const meter = form.querySelector('.pw-meter');
      $('password').addEventListener('input', () => {
        const pw = $('password').value;
        const s = strength(pw);
        meter.dataset.meter = s;
        meter.setAttribute('title', STRENGTH[s]);
        form.querySelector('[data-rule=len]').classList.toggle('ok', pw.length >= 8);
        form.querySelector('[data-rule=letter]').classList.toggle('ok', /[A-Za-z]/.test(pw));
        form.querySelector('[data-rule=num]').classList.toggle('ok', /\d/.test(pw));
      });
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = $('name').value.trim();
        const email = $('email').value.trim();
        const pw = $('password').value;
        if (name.length < 2) return fieldError(form, 'name', 'Please enter your name.');
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(email)) return fieldError(form, 'email', 'Please enter a valid email address.');
        if (pw.length < 8 || !/[A-Za-z]/.test(pw) || !/\d/.test(pw)) return fieldError(form, 'password', 'Use at least 8 characters with a letter and a number.');
        if (pw !== $('confirm').value) return fieldError(form, 'confirm', 'Passwords don\'t match.');
        if (!$('agree').checked) return fieldError(form, null, 'Please tick the box to confirm you\'ve read the note above.');
        fieldError(form, null, '');
        setBusy(form, true, 'Creating account…');
        try {
          const u = await Auth.signup(name, email, pw);
          toast('Welcome to Suraksha, ' + u.name.split(' ')[0] + '!', 'ok');
          location.hash = Contacts.all().length ? nextRoute() : '#/contacts';
        } catch (err) {
          setBusy(form, false, 'Create account');
          fieldError(form, err.field || null, err.message);
          form.classList.remove('shake'); void form.offsetWidth; form.classList.add('shake');
        }
      });
    }
  };
})();
