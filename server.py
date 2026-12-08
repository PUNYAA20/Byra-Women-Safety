#!/usr/bin/env python3
"""
Suraksha — lightweight backend (Python standard library only, no installs needed).

Serves the website and provides:
  GET  /api/config                    -> which server features are enabled
  --- accounts ---
  GET  /api/auth/me                   -> the signed-in user (or null)
  POST /api/auth/signup               -> create an account and sign in
  POST /api/auth/login                -> sign in
  POST /api/auth/logout               -> sign out
  POST /api/auth/delete               -> delete account (password required)
  GET  /api/me/data                   -> the user's backed-up contacts & settings
  PUT  /api/me/data                   -> save contacts & settings
  --- community ---
  GET  /api/stories                   -> visible community stories
  POST /api/stories                   -> publish a story (signed-in users)
  POST /api/stories/<id>/support      -> "I stand with you"
  POST /api/stories/<id>/report       -> report a story (hidden after REPORT_LIMIT distinct reports)
  --- emergency ---
  POST /api/sos                       -> send SOS SMS via Twilio (only if configured; never needs login)

Run:
  python server.py                    # http://localhost:8000
  python server.py --port 8080 --host 0.0.0.0

Optional automatic SMS (Twilio) — set environment variables before starting:
  TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM (your Twilio phone number, e.g. +1415...)
Set COOKIE_SECURE=1 when serving over HTTPS.
"""

import argparse
import base64
import hashlib
import hmac
import json
import os
import re
import secrets
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from http import HTTPStatus
from http.cookies import SimpleCookie
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(ROOT, "data")
STORIES_FILE = os.path.join(DATA_DIR, "stories.json")
USERS_FILE = os.path.join(DATA_DIR, "users.json")
SESSIONS_FILE = os.path.join(DATA_DIR, "sessions.json")

CATEGORIES = {"Harassment", "Stalking", "Workplace", "Travel", "Online", "Domestic", "Discrimination", "Other"}
REPORT_LIMIT = 3
MAX_BODY_BYTES = 64 * 1024

PBKDF2_ITERS = 600_000
SESSION_LONG = 30 * 24 * 3600     # "Keep me signed in"
SESSION_SHORT = 24 * 3600
EMAIL_RE = re.compile(r"^[^@\s]{1,64}@[^@\s]{1,190}\.[^@\s]{2,24}$")
SETTINGS_KEYS = {
    "name": str, "medical": str, "includeMedical": bool, "countdown": int, "siren": bool,
    "volumeTrigger": bool, "keyTrigger": bool, "autoUpdateMins": int, "theme": str,
}
COOKIE_SECURE = os.environ.get("COOKIE_SECURE", "").strip() in ("1", "true", "yes")

TWILIO_SID = os.environ.get("TWILIO_ACCOUNT_SID", "").strip()
TWILIO_TOKEN = os.environ.get("TWILIO_AUTH_TOKEN", "").strip()
TWILIO_FROM = os.environ.get("TWILIO_FROM", "").strip()
SMS_ENABLED = bool(TWILIO_SID and TWILIO_TOKEN and TWILIO_FROM)

_lock = threading.Lock()
_rate = {}  # (bucket, key) -> [timestamps]
_SALT = secrets.token_hex(16)


# ---------------------------------------------------------------- storage
def load_json(path, default):
    if not os.path.exists(path):
        return default
    try:
        with open(path, "r", encoding="utf-8") as f:
            return json.load(f)
    except (OSError, json.JSONDecodeError):
        return default


def save_json(path, data):
    os.makedirs(DATA_DIR, exist_ok=True)
    tmp = path + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
    os.replace(tmp, path)


def now_iso():
    return datetime.now(timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z")


def public_story(story):
    return {k: story[k] for k in ("id", "title", "body", "category", "author", "createdAt", "supports")}


def public_user(user):
    return {"id": user["id"], "name": user["name"], "email": user["email"], "createdAt": user["createdAt"]}


# ---------------------------------------------------------------- security helpers
def hash_password(password):
    salt = secrets.token_bytes(16)
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, PBKDF2_ITERS)
    return "pbkdf2_sha256$%d$%s$%s" % (PBKDF2_ITERS, salt.hex(), dk.hex())


def verify_password(password, stored):
    try:
        _, iters, salt, digest = stored.split("$")
        dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), bytes.fromhex(salt), int(iters))
        return hmac.compare_digest(dk.hex(), digest)
    except (ValueError, AttributeError):
        return False


_DUMMY_HASH = hash_password(secrets.token_hex(12))  # equalises timing for unknown emails


def token_key(token):
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def ip_hash(ip):
    return hashlib.sha256((_SALT + ip).encode()).hexdigest()[:16]


def rate_limited(bucket, who, limit, window_s):
    now = time.time()
    key = (bucket, who)
    with _lock:
        hits = [t for t in _rate.get(key, []) if now - t < window_s]
        if len(hits) >= limit:
            _rate[key] = hits
            return True
        hits.append(now)
        _rate[key] = hits
        return False


def clean_text(value, max_len):
    if not isinstance(value, str):
        return ""
    value = re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]", "", value).strip()
    return value[:max_len]


def password_problem(pw):
    if not isinstance(pw, str) or len(pw) < 8:
        return "Password must be at least 8 characters."
    if len(pw) > 128:
        return "Password is too long."
    if not re.search(r"[A-Za-z]", pw) or not re.search(r"\d", pw):
        return "Password must include at least one letter and one number."
    return None


def clean_contacts(items):
    out = []
    if not isinstance(items, list):
        return out
    for c in items[:50]:
        if not isinstance(c, dict):
            continue
        name, phone = clean_text(c.get("name"), 60), clean_text(c.get("phone"), 20)
        if not name or not re.fullmatch(r"[\d+\-\s()]{6,20}", phone):
            continue
        out.append({
            "id": clean_text(c.get("id"), 40) or secrets.token_hex(6),
            "name": name, "phone": phone,
            "relation": clean_text(c.get("relation"), 20) or "Other",
            "primary": bool(c.get("primary")),
            "addedAt": c.get("addedAt") if isinstance(c.get("addedAt"), (int, float)) else None,
        })
    return out


def clean_settings(s):
    out = {}
    if not isinstance(s, dict):
        return out
    for key, typ in SETTINGS_KEYS.items():
        v = s.get(key)
        if typ is bool and isinstance(v, bool):
            out[key] = v
        elif typ is int and isinstance(v, (int, float)) and not isinstance(v, bool):
            out[key] = max(0, min(60, int(v)))
        elif typ is str and isinstance(v, str):
            out[key] = clean_text(v, 200)
    return out


def send_sms(to, body):
    """Send one SMS through Twilio's REST API. Returns True on success."""
    url = "https://api.twilio.com/2010-04-01/Accounts/%s/Messages.json" % urllib.parse.quote(TWILIO_SID)
    data = urllib.parse.urlencode({"To": to, "From": TWILIO_FROM, "Body": body}).encode()
    auth = base64.b64encode(("%s:%s" % (TWILIO_SID, TWILIO_TOKEN)).encode()).decode()
    req = urllib.request.Request(url, data=data, method="POST", headers={"Authorization": "Basic " + auth})
    try:
        with urllib.request.urlopen(req, timeout=15) as r:
            return 200 <= r.status < 300
    except (urllib.error.URLError, OSError) as e:
        print("[sms] failed for %s: %s" % (to[:-4] + "****", e))
        return False


# ---------------------------------------------------------------- handler
class Handler(SimpleHTTPRequestHandler):
    server_version = "Suraksha/1.1"

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    # --- security headers on every response
    def end_headers(self):
        self.send_header("X-Content-Type-Options", "nosniff")
        # Send only the site's origin to other sites (map tile servers require it); never paths
        self.send_header("Referrer-Policy", "strict-origin-when-cross-origin")
        self.send_header("X-Frame-Options", "SAMEORIGIN")
        self.send_header("Permissions-Policy", "geolocation=(self), camera=(), microphone=()")
        super().end_headers()

    def log_message(self, fmt, *args):
        print("[%s] %s" % (self.log_date_time_string(), fmt % args))  # no client IPs

    def client_id(self):
        return ip_hash(self.client_address[0])

    def send_json(self, status, payload, cookies=None):
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        for c in cookies or []:
            self.send_header("Set-Cookie", c)
        self.end_headers()
        self.wfile.write(body)

    def read_json(self):
        length = int(self.headers.get("Content-Length") or 0)
        if length <= 0:
            return {}
        if length > MAX_BODY_BYTES:
            raise ValueError("Request too large.")
        try:
            data = json.loads(self.rfile.read(length).decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError):
            raise ValueError("Invalid JSON.")
        if not isinstance(data, dict):
            raise ValueError("Invalid request body.")
        return data

    # --- sessions
    def session_cookie(self, token, max_age):
        parts = ["sid=" + token, "Path=/", "HttpOnly", "SameSite=Lax"]
        if max_age is not None:
            parts.append("Max-Age=%d" % max_age)
        if COOKIE_SECURE:
            parts.append("Secure")
        return "; ".join(parts)

    def session_token(self):
        raw = self.headers.get("Cookie")
        if not raw:
            return None
        try:
            c = SimpleCookie(raw)
        except Exception:
            return None
        return c["sid"].value if "sid" in c else None

    def current_user(self):
        token = self.session_token()
        if not token:
            return None
        with _lock:
            sess = load_json(SESSIONS_FILE, {}).get(token_key(token))
            if not sess or sess.get("expires", 0) < time.time():
                return None
            return next((u for u in load_json(USERS_FILE, []) if u["id"] == sess["uid"]), None)

    def start_session(self, user_id, remember):
        token = secrets.token_urlsafe(32)
        ttl = SESSION_LONG if remember else SESSION_SHORT
        with _lock:
            sessions = load_json(SESSIONS_FILE, {})
            now = time.time()
            sessions = {k: v for k, v in sessions.items() if v.get("expires", 0) > now}
            sessions[token_key(token)] = {"uid": user_id, "expires": now + ttl, "created": int(now)}
            save_json(SESSIONS_FILE, sessions)
        return self.session_cookie(token, ttl if remember else None)

    # --- static files: block private paths and directory listings
    def blocked(self):
        path = urllib.parse.urlparse(self.path).path.lower()
        return (path.startswith("/data") or path.endswith(".py") or "/." in path
                or path.startswith("/__pycache__"))

    def list_directory(self, path):
        self.send_error(HTTPStatus.NOT_FOUND)
        return None

    def do_HEAD(self):
        if self.blocked():
            return self.send_error(HTTPStatus.NOT_FOUND)
        super().do_HEAD()

    # --- routing
    def do_GET(self):
        path = urllib.parse.urlparse(self.path).path
        if path == "/api/config":
            return self.send_json(200, {"sms": SMS_ENABLED, "accounts": True, "version": 2})
        if path == "/api/auth/me":
            user = self.current_user()
            return self.send_json(200, {"user": public_user(user) if user else None})
        if path == "/api/me/data":
            user = self.current_user()
            if not user:
                return self.send_json(401, {"error": "Please sign in."})
            return self.send_json(200, {"data": user.get("data", {})})
        if path == "/api/stories":
            with _lock:
                stories = [public_story(s) for s in load_json(STORIES_FILE, []) if not s.get("hidden")]
            stories.sort(key=lambda s: s["createdAt"], reverse=True)
            return self.send_json(200, {"stories": stories[:300]})
        if path.startswith("/api/"):
            return self.send_json(404, {"error": "Not found."})
        if self.blocked():
            return self.send_error(HTTPStatus.NOT_FOUND)
        super().do_GET()

    def parse_api_body(self):
        # JSON-only API: blocks cross-site HTML form posts (CSRF) together with SameSite cookies
        if not (self.headers.get("Content-Type") or "").lower().startswith("application/json"):
            self.send_json(415, {"error": "Content-Type must be application/json."})
            return None
        try:
            return self.read_json()
        except ValueError as e:
            self.send_json(400, {"error": str(e)})
            return None

    def do_POST(self):
        path = urllib.parse.urlparse(self.path).path
        if not path.startswith("/api/"):
            return self.send_json(404, {"error": "Not found."})
        data = self.parse_api_body()
        if data is None:
            return
        routes = {
            "/api/auth/signup": self.signup, "/api/auth/login": self.login,
            "/api/auth/logout": self.logout, "/api/auth/delete": self.delete_account,
            "/api/stories": self.create_story, "/api/sos": self.sos,
        }
        if path in routes:
            return routes[path](data)
        m = re.fullmatch(r"/api/stories/([A-Za-z0-9_-]{1,40})/(support|report)", path)
        if m:
            return self.story_action(m.group(1), m.group(2), data)
        return self.send_json(404, {"error": "Not found."})

    def do_PUT(self):
        path = urllib.parse.urlparse(self.path).path
        if path != "/api/me/data":
            return self.send_json(404, {"error": "Not found."})
        data = self.parse_api_body()
        if data is None:
            return
        return self.save_user_data(data)

    # --- accounts
    def signup(self, data):
        if rate_limited("signup", self.client_id(), 5, 3600):
            return self.send_json(429, {"error": "Too many sign-ups from this network. Please try again later."})
        name = clean_text(data.get("name"), 60)
        email = clean_text(data.get("email"), 254).lower()
        password = data.get("password")
        if len(name) < 2:
            return self.send_json(400, {"error": "Please enter your name.", "field": "name"})
        if not EMAIL_RE.match(email):
            return self.send_json(400, {"error": "Please enter a valid email address.", "field": "email"})
        problem = password_problem(password)
        if problem:
            return self.send_json(400, {"error": problem, "field": "password"})
        pw_hash = hash_password(password)
        with _lock:
            users = load_json(USERS_FILE, [])
            if any(u["email"] == email for u in users):
                return self.send_json(409, {"error": "An account with this email already exists. Try signing in.", "field": "email"})
            user = {"id": secrets.token_hex(8), "name": name, "email": email, "password": pw_hash,
                    "createdAt": now_iso(), "data": {"contacts": [], "settings": {}}}
            users.append(user)
            save_json(USERS_FILE, users)
        cookie = self.start_session(user["id"], True)
        return self.send_json(201, {"user": public_user(user)}, [cookie])

    def login(self, data):
        email = clean_text(data.get("email"), 254).lower()
        password = data.get("password") if isinstance(data.get("password"), str) else ""
        if rate_limited("login-ip", self.client_id(), 20, 900) or rate_limited("login-email", email, 8, 900):
            return self.send_json(429, {"error": "Too many sign-in attempts. Please wait 15 minutes and try again."})
        with _lock:
            user = next((u for u in load_json(USERS_FILE, []) if u["email"] == email), None)
        ok = verify_password(password, user["password"] if user else _DUMMY_HASH)
        if not user or not ok:
            return self.send_json(401, {"error": "Incorrect email or password."})
        cookie = self.start_session(user["id"], bool(data.get("remember", True)))
        return self.send_json(200, {"user": public_user(user)}, [cookie])

    def logout(self, data):
        token = self.session_token()
        if token:
            with _lock:
                sessions = load_json(SESSIONS_FILE, {})
                if sessions.pop(token_key(token), None) is not None:
                    save_json(SESSIONS_FILE, sessions)
        return self.send_json(200, {"ok": True}, [self.session_cookie("", 0)])

    def delete_account(self, data):
        user = self.current_user()
        if not user:
            return self.send_json(401, {"error": "Please sign in."})
        if not verify_password(data.get("password") if isinstance(data.get("password"), str) else "", user["password"]):
            return self.send_json(403, {"error": "Incorrect password."})
        with _lock:
            save_json(USERS_FILE, [u for u in load_json(USERS_FILE, []) if u["id"] != user["id"]])
            save_json(SESSIONS_FILE, {k: v for k, v in load_json(SESSIONS_FILE, {}).items() if v.get("uid") != user["id"]})
            stories = load_json(STORIES_FILE, [])
            for s in stories:
                if s.get("userId") == user["id"]:
                    s["userId"] = None
            save_json(STORIES_FILE, stories)
        return self.send_json(200, {"ok": True}, [self.session_cookie("", 0)])

    def save_user_data(self, data):
        user = self.current_user()
        if not user:
            return self.send_json(401, {"error": "Please sign in."})
        clean = {"contacts": clean_contacts(data.get("contacts")), "settings": clean_settings(data.get("settings")),
                 "updatedAt": int(time.time() * 1000)}
        with _lock:
            users = load_json(USERS_FILE, [])
            for u in users:
                if u["id"] == user["id"]:
                    u["data"] = clean
                    if clean["settings"].get("name"):
                        u["name"] = clean["settings"]["name"][:60]
            save_json(USERS_FILE, users)
        return self.send_json(200, {"ok": True, "updatedAt": clean["updatedAt"]})

    # --- community
    def create_story(self, data):
        user = self.current_user()
        if not user:
            return self.send_json(401, {"error": "Please sign in to share a story."})
        if rate_limited("story", user["id"], 5, 3600):
            return self.send_json(429, {"error": "You've shared several stories recently. Please try again later."})
        title = clean_text(data.get("title"), 120)
        body = clean_text(data.get("body"), 5000)
        category = data.get("category") if data.get("category") in CATEGORIES else "Other"
        author = clean_text(data.get("author"), 40) or "Anonymous"
        if len(title) < 3:
            return self.send_json(400, {"error": "Title must be at least 3 characters."})
        if len(body) < 20:
            return self.send_json(400, {"error": "Story must be at least 20 characters."})
        story = {
            "id": secrets.token_urlsafe(9), "title": title, "body": body, "category": category, "author": author,
            "createdAt": now_iso(), "userId": user["id"],
            "supports": 0, "supporters": [], "reporters": [], "reports": [], "hidden": False,
        }
        with _lock:
            stories = load_json(STORIES_FILE, [])
            stories.append(story)
            save_json(STORIES_FILE, stories)
        return self.send_json(201, {"story": public_story(story)})

    def story_action(self, story_id, action, data):
        who = self.client_id()
        if rate_limited("action", who, 120, 3600):
            return self.send_json(429, {"error": "Too many requests."})
        with _lock:
            stories = load_json(STORIES_FILE, [])
            story = next((s for s in stories if s["id"] == story_id), None)
            if not story:
                return self.send_json(404, {"error": "Story not found."})
            if action == "support":
                if who not in story.setdefault("supporters", []):
                    story["supporters"].append(who)
                    story["supports"] = len(story["supporters"])
            else:
                if who not in story.setdefault("reporters", []):
                    story["reporters"].append(who)
                    story.setdefault("reports", []).append({
                        "reason": clean_text(data.get("reason"), 80) or "Unspecified", "at": int(time.time()),
                    })
                    if len(story["reporters"]) >= REPORT_LIMIT:
                        story["hidden"] = True
            save_json(STORIES_FILE, stories)
            supports = story.get("supports", 0)
        return self.send_json(200, {"ok": True, "supports": supports})

    # --- emergency (intentionally does NOT require an account)
    def sos(self, data):
        if not SMS_ENABLED:
            return self.send_json(503, {"error": "SMS gateway is not configured on this server."})
        if rate_limited("sos", self.client_id(), 30, 3600):
            return self.send_json(429, {"error": "Too many alerts from this device. Use the manual buttons."})
        message = clean_text(data.get("message"), 1000)
        recipients = data.get("to") if isinstance(data.get("to"), list) else []
        numbers = [n.strip() for n in recipients[:10] if isinstance(n, str) and re.fullmatch(r"\+\d{8,15}", n.strip())]
        if not message or not numbers:
            return self.send_json(400, {"error": "A message and at least one valid number (+countrycode) are required."})
        sent = sum(1 for n in dict.fromkeys(numbers) if send_sms(n, message))
        return self.send_json(200, {"sent": sent, "total": len(numbers)})


def main():
    parser = argparse.ArgumentParser(description="Suraksha web server")
    parser.add_argument("--host", default=os.environ.get("HOST", "127.0.0.1"), help="bind address (use 0.0.0.0 for your network)")
    parser.add_argument("--port", type=int, default=int(os.environ.get("PORT", "8000")))
    args = parser.parse_args()

    os.makedirs(DATA_DIR, exist_ok=True)
    httpd = ThreadingHTTPServer((args.host, args.port), Handler)
    shown = "localhost" if args.host in ("127.0.0.1", "0.0.0.0") else args.host
    print("Suraksha running at  http://%s:%d" % (shown, args.port))
    print("Accounts:            enabled (data/users.json)")
    print("SMS gateway:         %s" % ("ENABLED (Twilio)" if SMS_ENABLED else "not configured — alerts are sent from the user's device"))
    print("Press Ctrl+C to stop.")
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\nStopped.")
    finally:
        httpd.server_close()


if __name__ == "__main__":
    main()
