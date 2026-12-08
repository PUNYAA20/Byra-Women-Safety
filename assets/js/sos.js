/* ==========================================================================
   Suraksha — Emergency SOS engine
   Sequence of operation:
     1. Activation  — SOS button, volume-key long press, or "S" key long press
     2. Countdown   — short cancellable delay to prevent accidental alerts
     3. Trigger     — mark emergency active, start siren (optional), acquire GPS fix
     4. Notify      — compose alert with location link; send automatically via the
                      server SMS gateway if configured, otherwise open the device's
                      SMS / WhatsApp / share sheet pre-filled for every contact
     5. Track       — keep watching location; send periodic updates
     6. Resolve     — user ends the emergency and can send an "I'm safe" message
   ========================================================================== */
(function () {
  'use strict';

  const HOLD_MS = 2000;
  const listeners = new Set();

  const SOS = {
    active: false,
    startedAt: null,
    position: null,
    locError: null,
    watchId: null,
    updateTimer: null,
    countdownTimer: null,
    countingDown: false,

    on(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    emit() { listeners.forEach((fn) => { try { fn(SOS); } catch (e) { console.error(e); } }); document.dispatchEvent(new CustomEvent('sos:change')); },

    /* ---------- Message composition ---------- */
    buildMessage(kind, pt) {
      const s = Settings.get();
      const who = s.name ? s.name.trim() : 'Your contact';
      const loc = pt
        ? Geo.mapsLink(pt) + ' (±' + pt.accuracy + ' m, ' + fmt.time(pt.time) + ')'
        : 'Location unavailable — please call me.';
      const med = s.includeMedical && s.medical ? '\nMedical info: ' + s.medical.trim() : '';
      switch (kind) {
        case 'sos':
          return 'EMERGENCY SOS from ' + who + '. I may be in danger and need help immediately. Please call me or come now.\nMy location: ' + loc + med + '\n— sent via Suraksha safety app';
        case 'update':
          return 'SOS UPDATE from ' + who + ' — emergency still active.\nLatest location: ' + loc;
        case 'safe':
          return who + ' is SAFE now. The emergency alert has ended. Thank you for being there.';
        case 'test':
          return 'TEST ALERT from ' + who + ': this is only a test of my Suraksha safety app — no action needed. You are saved as one of my emergency contacts.';
        case 'location':
        default:
          return who + ' is sharing their location with you: ' + loc;
      }
    },

    /* ---------- Dispatch to contacts ---------- */
    async dispatch(kind, pt, extra) {
      const contacts = Contacts.sorted();
      const message = (extra && extra.message) || SOS.buildMessage(kind, pt);
      const entry = Alerts.add({
        type: kind,
        message,
        location: pt || null,
        recipients: contacts.map((c) => c.name),
        channel: Api.sms ? 'gateway' : 'device',
        status: contacts.length ? (Api.sms ? 'sending' : 'ready') : 'no-contacts'
      });
      if (contacts.length && Api.sms) {
        try {
          const res = await Api.req('POST', 'sos', { to: contacts.map((c) => Msg.intl(c.phone)), message });
          const ok = res && res.sent ? res.sent : 0;
          Alerts.update(entry.id, { status: ok === contacts.length ? 'sent' : (ok ? 'partial' : 'failed'), detail: ok + '/' + contacts.length + ' delivered to SMS gateway' });
          toast(ok ? 'Alert sent to ' + ok + ' contact(s) by SMS.' : 'SMS gateway failed — use the buttons to send manually.', ok ? 'ok' : 'warn');
        } catch (e) {
          Alerts.update(entry.id, { status: 'failed', detail: e.message, channel: 'device' });
          toast('Automatic SMS failed — send using the buttons below.', 'warn');
        }
      }
      return { message, entry, contacts };
    },

    /* ---------- Activation with countdown ---------- */
    request(source) {
      if (SOS.active) { location.hash = '#/sos'; return; }
      if (SOS.countingDown) return;
      const secs = Number(Settings.get().countdown) || 0;
      if (secs <= 0) { SOS.trigger(source); return; }
      SOS.countingDown = true;
      const overlay = document.getElementById('countdown');
      const num = overlay.querySelector('.cd-num');
      const ring = overlay.querySelector('.cd-ring-fg');
      const srcEl = overlay.querySelector('.cd-source');
      srcEl.textContent = source === 'hardware' ? 'Activated by long-pressing a key' : 'SOS button pressed';
      overlay.hidden = false;
      document.body.classList.add('no-scroll');
      if (navigator.vibrate) navigator.vibrate(200);
      let left = secs;
      const total = secs;
      const C = 2 * Math.PI * 54;
      ring.style.strokeDasharray = C;
      const paint = () => { num.textContent = left; ring.style.strokeDashoffset = String(C * (1 - left / total)); };
      paint();
      overlay.querySelector('[data-cd=cancel]').focus();
      SOS.countdownTimer = setInterval(() => {
        left -= 1;
        if (left <= 0) { SOS.closeCountdown(); SOS.trigger(source); return; }
        if (navigator.vibrate) navigator.vibrate(80);
        paint();
      }, 1000);
    },
    closeCountdown() {
      clearInterval(SOS.countdownTimer);
      SOS.countingDown = false;
      const overlay = document.getElementById('countdown');
      overlay.hidden = true;
      document.body.classList.remove('no-scroll');
    },
    cancelCountdown() { SOS.closeCountdown(); toast('SOS cancelled.'); },

    /* ---------- Trigger ---------- */
    async trigger(source) {
      if (SOS.active) return;
      SOS.active = true;
      SOS.startedAt = Date.now();
      SOS.position = Geo.last();
      SOS.locError = null;
      Store.set('sosActive', { startedAt: SOS.startedAt, source: source || 'button' });
      if (Settings.get().siren) Siren.start();
      if (navigator.vibrate) navigator.vibrate([300, 100, 300]);
      location.hash = '#/sos';
      SOS.emit();
      Notify.show('SOS activated', 'Getting your location and alerting your emergency contacts…');

      let pt = null;
      try { pt = await Geo.get(10000); SOS.position = pt; } catch (e) { SOS.locError = e.message; pt = SOS.position; }
      SOS.emit();
      await SOS.dispatch('sos', pt);
      SOS.startTracking();
      SOS.emit();
    },

    startTracking() {
      Geo.clear(SOS.watchId);
      SOS.watchId = Geo.watch(
        (pt) => { SOS.position = pt; SOS.locError = null; SOS.emit(); },
        (err) => { SOS.locError = err.message; SOS.emit(); }
      );
      clearInterval(SOS.updateTimer);
      const mins = Number(Settings.get().autoUpdateMins) || 0;
      if (mins > 0) {
        SOS.updateTimer = setInterval(() => {
          if (!SOS.active) return;
          if (Api.sms) SOS.sendUpdate(true);
          else {
            toast('Reminder: send your updated location to your contacts.', 'warn');
            Notify.show('SOS still active', 'Open Suraksha to send your updated location.');
          }
        }, mins * 60000);
      }
    },

    async sendUpdate(auto) {
      let pt = SOS.position;
      try { pt = await Geo.get(8000); SOS.position = pt; } catch (e) { /* use last known */ }
      const r = await SOS.dispatch('update', pt);
      if (!auto) SOS.emit();
      return r;
    },

    async end(sendSafe) {
      SOS.active = false;
      Geo.clear(SOS.watchId);
      SOS.watchId = null;
      clearInterval(SOS.updateTimer);
      Siren.stop();
      Store.remove('sosActive');
      let r = null;
      if (sendSafe) r = await SOS.dispatch('safe', SOS.position);
      else Alerts.add({ type: 'ended', message: 'Emergency ended without notifying contacts.', recipients: [], channel: 'none', status: 'done' });
      SOS.emit();
      return r;
    },

    /* Resume an emergency that was active before a page reload */
    resume() {
      const saved = Store.get('sosActive', null);
      if (!saved) return;
      SOS.active = true;
      SOS.startedAt = saved.startedAt;
      SOS.position = Geo.last();
      SOS.startTracking();
      SOS.emit();
    },

    /* ---------- Hardware triggers: long press of volume key / "S" key ---------- */
    initKeyTriggers() {
      const VOL_KEYS = ['AudioVolumeUp', 'AudioVolumeDown', 'VolumeUp', 'VolumeDown'];
      const VOL_CODES = [24, 25, 174, 175, 182, 183];
      const timers = {};
      const isTyping = (el) => el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));

      document.addEventListener('keydown', (e) => {
        const s = Settings.get();
        const isVol = VOL_KEYS.includes(e.key) || VOL_CODES.includes(e.keyCode);
        const isS = (e.key === 's' || e.key === 'S') && !e.ctrlKey && !e.metaKey && !e.altKey && !isTyping(e.target);
        let id = null;
        if (isVol && s.volumeTrigger) id = 'vol';
        else if (isS && s.keyTrigger) id = 'key';
        if (!id) return;
        if (timers[id]) return; // already holding (auto-repeat)
        timers[id] = setTimeout(() => { timers[id] = 'fired'; SOS.request('hardware'); }, HOLD_MS);
      });
      document.addEventListener('keyup', (e) => {
        const isVol = VOL_KEYS.includes(e.key) || VOL_CODES.includes(e.keyCode);
        const id = isVol ? 'vol' : ((e.key === 's' || e.key === 'S') ? 'key' : null);
        if (!id || !timers[id]) return;
        if (timers[id] !== 'fired') clearTimeout(timers[id]);
        delete timers[id];
      });
      window.addEventListener('blur', () => {
        Object.keys(timers).forEach((k) => { if (timers[k] !== 'fired') clearTimeout(timers[k]); delete timers[k]; });
      });
    },

    init() {
      const overlay = document.getElementById('countdown');
      overlay.querySelector('[data-cd=cancel]').addEventListener('click', () => SOS.cancelCountdown());
      overlay.querySelector('[data-cd=now]').addEventListener('click', () => { SOS.closeCountdown(); SOS.trigger('button'); });
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && SOS.countingDown) SOS.cancelCountdown(); });
      SOS.initKeyTriggers();
      SOS.resume();
    }
  };

  window.SOS = SOS;
})();
