# Suraksha — Women's Safety & Empowerment Platform

*Empowering Women Through Technology: A Comprehensive Safety Platform for Real-Time Alerts, Community Support, and Secure Reporting.*

A responsive web app (desktop and mobile) that puts all 12 modules from the project description in one place, with no build step and no dependencies to install.

## Run it

**Recommended: with the server.** Community stories are shared between users and automatic SMS is available.

```powershell
python server.py
```
Then open **http://localhost:8000**. Use `python server.py --port 8080` for another port, or `--host 0.0.0.0` to allow other devices on your network.

**Quick preview without the server:** double-click `index.html`. Everything works, but community stories are saved only in that browser.

> **Phones and location:** browsers allow GPS only on `https://` sites or `localhost`. To test on a phone, deploy the site to any HTTPS host, or use an HTTPS tunnel to your computer.

## Modules

| Module | Route | What it does |
|---|---|---|
| Safety Dashboard | `#/` | SOS button, status tiles, all modules, the 3-stage workflow, helplines |
| Emergency SOS | `#/sos` | Countdown, GPS capture, alert to all contacts, live tracking, location updates, alarm, "I'm safe" |
| Emergency Contacts | `#/contacts` | Add, edit, delete; primary contact; validation; pick from phone contacts (Android Chrome) |
| GPS Location Sharing | `#/location` | Map, find my location, share with contacts, live tracking, last shared location |
| Emergency Notifications | `#/alerts` | Log of every alert (time, location, recipients, delivery status); browser notifications |
| Community Stories | `#/community` | Post anonymously or under a pseudonym, filter by category, "I stand with you", report and moderation |
| Crime-Rate Graphs | `#/crime` | State bar chart (rate or cases), map, category doughnut, trend line, compare two states, data table |
| Safety Tips / Prevention | `#/safety` | 8 categories of tips, preparedness checklist with progress |
| Self-Defence | `#/self-defence` | Principles, 8 step-by-step techniques, escape strategies, warning signs |
| Women's Safety Laws | `#/laws` | BNS, BNSS, PWDVA, POSH, Dowry, IT Act and more; search and filter; IPC → BNS table |
| Complaint Guidance | `#/complaint` | 7-step process, FIR / Zero FIR / e-FIR, what to do if police refuse, official portals, **incident journal** with export |
| Domestic Violence Support | `#/dv-support` | Forms of abuse, PWDVA rights, where to get help, safety plan (not saved), legal steps |
| Safety Gadgets | `#/gadgets` | 8 devices: what each does, when it helps, usage tips, legal notes |

| Sign in / Create account | `#/login`, `#/signup` | Optional accounts. Emergency contacts and settings are backed up and synced across devices |

On every page there is also a floating SOS button, a **Quick exit** button (or press Esc twice) that jumps to a neutral page, light and dark themes, and settings.

## How the SOS works

1. **Activation:** tap the SOS button, long-press a **volume key** for 2 s, or hold **S** on a keyboard for 2 s.
2. **Countdown:** a cancellable countdown (0/3/5/10 s, set in Settings) prevents accidental alerts.
3. **Trigger:** the emergency becomes active and survives a page reload. An optional loud siren and vibration start, and a GPS fix is requested. If GPS fails, the last known location is used.
4. **Notify:** a message is composed with the user's name, a Google Maps link, accuracy, time and optional medical info.
   - If the server has an SMS gateway, it is **sent automatically** to every contact.
   - Otherwise the phone's messaging app opens with the message and all recipients filled in. Per-contact SMS, WhatsApp, Call and system Share are also offered.
5. **Track:** location keeps updating. "Send updated location" resends it, and automatic resends or reminders run every N minutes.
6. **Resolve:** "I'm safe" ends tracking and the alarm, and can notify contacts.

Every step is recorded in the Notifications log.

**Volume-button note:** most mobile browsers keep the volume keys for themselves. The listener (`AudioVolumeUp` / `AudioVolumeDown`) works when the site is wrapped as an Android app (WebView or TWA) that forwards key events, and in browsers that pass them through. Be clear about this in any formal write-up.

## Accounts (login and signup)

Accounts are **optional by design**: SOS, location sharing and every information page work without signing in, so nobody meets a login screen during an emergency.

- **What an account gives you:** emergency contacts and settings are backed up to the server and restored when you sign in on any device. Contacts already on the device are merged in, matched by phone number, so none are lost. Posting a community story requires an account; you can still post as "Anonymous".
- **What stays on the device:** alert history and the incident journal are never uploaded.
- **Security:**
  - Passwords are hashed with PBKDF2-SHA256 (600,000 iterations, random salt) and never stored in plain text.
  - Sessions use an HttpOnly, SameSite=Lax cookie that lasts 30 days with "Keep me signed in", or 24 hours without it. The server stores only a hash of the session token.
  - The API accepts only JSON, which blocks cross-site form posts.
  - Sign-in attempts are rate-limited per network and per email, and sign-in errors don't reveal whether an email is registered.
  - `data/` is never served over HTTP. When hosting on HTTPS, set `COOKIE_SECURE=1`.
- **Sign out** offers "Sign out & remove my data from this device" for shared phones. **Settings → Account** lets you delete the account (password required).
- **Not included:** a password-reset email, which needs an email service. Add one (e.g. SMTP or SendGrid) before a public launch.

## Optional: automatic SMS (Twilio)

```powershell
$env:TWILIO_ACCOUNT_SID = "ACxxxxxxxx"
$env:TWILIO_AUTH_TOKEN  = "your_token"
$env:TWILIO_FROM        = "+1XXXXXXXXXX"
python server.py
```
Numbers are sent in international format (bare 10-digit numbers are treated as Indian, +91). The `/api/sos` endpoint is rate-limited. Before a public launch, put it behind user login so it can't be misused to send SMS.

## Project structure

```
index.html                 App shell (navigation, SOS countdown overlay, modal)
assets/css/styles.css      All styles, light/dark themes, responsive layout
assets/js/content.js       All text content and data: helplines, laws, tips, crime statistics
assets/js/core.js          Storage, API client, icons, geolocation, SMS/WhatsApp links, alerts log, siren, maps
assets/js/sos.js           SOS engine: activation → countdown → trigger → notify → track → resolve
assets/js/views-emergency.js  Dashboard, SOS, Contacts, Location, Notifications, Settings
assets/js/views-info.js    Community, Crime, Safety tips, Self-defence, Laws, Complaint, DV support, Gadgets
assets/js/views-auth.js    Sign in and Create account pages
assets/js/app.js           Router, navigation, theme, quick exit
server.py                  Python standard-library server + REST API (accounts, stories, SOS SMS)
data/                      Created automatically: users.json, sessions.json, stories.json (never served)
```

## Privacy

- Contacts, alert history, the incident journal and settings are stored **only in the user's browser** (localStorage). They leave the device only when the user sends an alert or shares their location.
- The domestic-violence safety plan is never saved.
- The server stores community stories. To limit duplicate supports and reports it stores only a salted hash of each client's IP, and it does not log IP addresses.
- Stories reported by 3 different users are hidden automatically. To review or restore them, edit `"hidden"` in `data/stories.json`.

## Notes for patent and documentation (section 8 of the description)

- **Crime statistics** in `assets/js/content.js` are from NCRB *Crime in India 2022*. National totals are confirmed by published reports. **Check every state figure against the official NCRB tables before citing it**, and edit them there.
- The app **does not** automatically contact the police, record audio or video, or track users in the background. Live tracking runs only while the app is open and the user has turned it on.
- **Already implemented:** everything listed above. **Possible future work:** native Android app (reliable volume-key trigger, background tracking), user accounts, a moderator dashboard, push notifications to contacts, and verified live crime data.
- Legal content reflects the BNS and BNSS, in force from 1 July 2024. It is awareness material, not legal advice.

## Libraries (loaded from CDN; the app still works offline without them)

- [Leaflet 1.9.4](https://leafletjs.com) with OpenStreetMap tiles, for maps
- [Chart.js 4.4.1](https://www.chartjs.org), for charts
- Plus Jakarta Sans font (Google Fonts)

## License

Released under the [MIT License](LICENSE). The safety, legal and crime-statistics content is provided for awareness only and is not legal advice.
