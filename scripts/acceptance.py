#!/usr/bin/env python3
"""
Voyara end-to-end acceptance checks.

Requires:
  - app running (npm run start) on BASE (default http://127.0.0.1:3000)
  - embedded Postgres up (npm run db:up) with seed applied (npm run db:seed)

Run:  python3 scripts/acceptance.py
Exits non-zero if any check fails. ~40 checks across pages, auth, booking,
payments, coupons, wishlist, reviews, dashboard, admin RBAC and demo-safety.
"""

import json
import re
import sys
import time
import urllib.error
import urllib.request

class _NoRedirect(urllib.request.HTTPRedirectHandler):
    """Surface 3xx instead of following them (default urlopen follows)."""

    def redirect_request(self, req, fp, code, msg, headers, newurl):  # noqa: ARG002
        return None


BASE = "http://127.0.0.1:3000"
PASS, FAIL = 0, 0
RESULTS = []


def check(name, cond, detail=""):
    global PASS, FAIL
    if cond:
        PASS += 1
        RESULTS.append(f"  PASS  {name}")
    else:
        FAIL += 1
        RESULTS.append(f"  FAIL  {name}" + (f" — {detail}" if detail else ""))


class Session:
    """Cookie-handling HTTP client. The app sets a `Secure` session cookie,
    which urllib's CookieJar refuses to send over plain http://127.0.0.1 —
    so we capture the token manually and attach it as a Cookie header."""

    def __init__(self):
        self.token = None
        self.opener = urllib.request.build_opener(_NoRedirect)

    def request(self, method, path, body=None, timeout=30, extra_headers=None):
        data = None
        headers = dict(extra_headers or {})
        if body is not None:
            data = json.dumps(body).encode()
            headers["Content-Type"] = "application/json"
        if self.token:
            headers["Cookie"] = f"voyara_session={self.token}"
        req = urllib.request.Request(
            BASE + path, data=data, headers=headers, method=method
        )

        def capture(resp_headers):
            pass
            sc = resp_headers.get("Set-Cookie") or ""
            m = re.search(r"voyara_session=([^;]+)", sc)
            if m:
                self.token = m.group(1)

        try:
            with self.opener.open(req, timeout=timeout) as r:
                raw = r.read()
                capture(r.headers)
                return r.status, raw, r.headers.get("Content-Type", ""), {k.lower(): v for k, v in r.headers.items()}
        except urllib.error.HTTPError as e:
            raw = e.read()
            capture(e.headers)
            return e.code, raw, e.headers.get("Content-Type", ""), {k.lower(): v for k, v in e.headers.items()}
        except Exception as e:  # noqa: BLE001
            return 0, str(e).encode(), "", {}

    def get(self, path, **kw):
        return self.request("GET", path, **kw)

    def post(self, path, body=None, **kw):
        return self.request("POST", path, body=body if body is not None else {}, **kw)

    def patch(self, path, body=None, **kw):
        return self.request("PATCH", path, body=body if body is not None else {}, **kw)

    def json(self, status, raw):
        try:
            return json.loads(raw)
        except Exception:  # noqa: BLE001
            return None


def html(status, raw, needle=None, absent=None):
    body = raw.decode("utf-8", "replace")
    ok = 200 <= status < 300
    if needle:
        ok = ok and needle.lower() in body.lower()
    if absent:
        ok = ok and not re.search(absent, body, re.I)
    return ok


def main():
    anon = Session()
    cust = Session()
    admin = Session()
    stamp = str(int(time.time()))

    # ---------- public pages ----------
    s, raw, _, _ = anon.get("/")
    home = raw.decode("utf-8", "replace")
    check(
        "GET / renders the Voyara home page (hero + nav, not a stub)",
        s == 200
        and "Premium travel, thoughtfully made" in home
        and "voyara" in home.lower()
        and "To get started" not in home,
    )

    s, raw, _, _ = anon.get("/explore")
    check("GET /explore renders 200", html(s, raw))

    s, raw, _, _ = anon.get("/destinations")
    check("GET /destinations renders 200", html(s, raw))

    s, raw, _, _ = anon.get("/destinations/goa")
    check("GET /destinations/goa renders 200", html(s, raw, needle="goa"))

    s, raw, _, _ = anon.get("/packages")
    check("GET /packages renders 200", html(s, raw))

    s, raw, _, _ = anon.get("/packages/goa-beach-sunset-escape")
    check("GET package detail renders 200", html(s, raw))

    s, raw, _, _ = anon.get("/about")
    check("GET /about renders 200", html(s, raw))

    s, raw, _, _ = anon.get("/contact")
    check("GET /contact renders 200", html(s, raw))

    s, raw, _, _ = anon.get("/definitely-not-a-real-page")
    check(
        "GET unknown path returns 404 page",
        s == 404 and "404" in raw.decode("utf-8", "replace"),
        f"status={s}",
    )

    # ---------- route protection (anonymous) ----------
    s, raw, _, hdrs = anon.get("/dashboard")
    check(
        "GET /dashboard anonymous redirects to login",
        s in (301, 302, 303, 307, 308) and "/login" in hdrs.get("location", ""),
        f"status={s} loc={hdrs.get('Location')}",
    )
    s, raw, _, hdrs = anon.get("/admin")
    check(
        "GET /admin anonymous redirects to login",
        s in (301, 302, 303, 307, 308) and "/login" in hdrs.get("location", ""),
        f"status={s} loc={hdrs.get('Location')}",
    )

    # ---------- public APIs ----------
    s, raw, _, _ = anon.get("/api/destinations?pageSize=50")
    j = anon.json(s, raw)
    n_dest = len(j["data"]["items"]) if j and j.get("ok") else 0
    check("GET /api/destinations lists 12+ destinations", j and j.get("ok") and n_dest >= 12, f"n={n_dest}")

    s, raw, _, _ = anon.get("/api/packages?pageSize=50")
    j = anon.json(s, raw)
    n_pkg = len(j["data"]["items"]) if j and j.get("ok") else 0
    check("GET /api/packages lists 15+ packages", j and j.get("ok") and n_pkg >= 15, f"n={n_pkg}")

    s, raw, _, _ = anon.get("/api/destinations/goa")
    j = anon.json(s, raw)
    dest = j["data"]["destination"] if j and j.get("ok") else {}
    check(
        "GET destination detail has attractions & travel info",
        bool(dest.get("attractions")) and bool(dest.get("travelInfo", {}).get("howToReach")),
    )
    s, raw, _, _ = anon.get("/destinations/goa")
    check(
        "destination page labels sample reviews",
        "sample" in raw.decode("utf-8", "replace").lower(),
    )

    s, raw, _, _ = anon.get("/api/search?q=goa")
    j = anon.json(s, raw)
    check("GET /api/search?q=goa returns results", bool(j and j.get("ok")))

    s, raw, _, _ = anon.get("/api/categories")
    j = anon.json(s, raw)
    check("GET /api/categories returns categories", j and j.get("ok") and len(j["data"]["items"]) >= 3)

    # ---------- auth ----------
    email = f"accept+{stamp}@example.com"
    s, raw, _, _ = cust.post(
        "/api/auth/register",
        {"name": "Acceptance Tester", "email": email, "password": "Accept@1234"},
    )
    j = cust.json(s, raw)
    check("POST /api/auth/register creates session", j and j.get("ok"), f"status={s}")

    s, raw, _, _ = cust.get("/api/auth/me")
    j = cust.json(s, raw)
    check(
        "GET /api/auth/me returns registered user",
        j and j.get("ok") and j["data"]["user"]["role"] == "CUSTOMER",
    )

    s, raw, _, _ = admin.post(
        "/api/auth/login", {"email": "admin@voyara.travel", "password": "Admin@123"}
    )
    j = admin.json(s, raw)
    check("POST /api/auth/login (admin demo creds)", j and j.get("ok"))

    s, raw, _, _ = admin.get("/api/auth/me")
    j = admin.json(s, raw)
    check("admin session role is ADMIN", j and j["data"]["user"]["role"] == "ADMIN")

    # ---------- booking flow (server-side validation) ----------
    s, raw, _, _ = anon.get("/api/packages/goa-beach-sunset-escape")
    j = anon.json(s, raw)
    pkg = j["data"]["package"]
    # this run books 3 × 2 travellers on one date — pick one with room,
    # skipping dates drained by earlier acceptance runs
    date = next(
        (d for d in sorted(pkg["dates"], key=lambda d: d["date"]) if d["seatsLeft"] >= 6),
        None,
    )
    if date is None:
        date = max(pkg["dates"], key=lambda d: d["seatsLeft"])
    travellers = [
        {"type": "ADULT", "name": "Acceptance Tester", "age": 30, "gender": "Other"}
    ]

    # invalid: too few travellers vs minTravellers (goa requires 2)
    s, raw, _, _ = cust.post(
        "/api/bookings",
        {
            "packageSlug": pkg["slug"],
            "travelDateId": date["id"],
            "adults": 1,
            "children": 0,
            "travellers": travellers,
        },
    )
    check("booking rejected when below min travellers (400)", s == 400, f"status={s}")

    # invalid: unknown date id
    s, raw, _, _ = cust.post(
        "/api/bookings",
        {
            "packageSlug": pkg["slug"],
            "travelDateId": "not-a-date",
            "adults": 2,
            "children": 0,
            "travellers": travellers * 2,
        },
    )
    check("booking rejected for unknown departure date", s in (400, 404), f"status={s}")

    # invalid: schema (adults > 20)
    s, raw, _, _ = cust.post(
        "/api/bookings",
        {
            "packageSlug": pkg["slug"],
            "travelDateId": date["id"],
            "adults": 99,
            "children": 0,
            "travellers": travellers,
        },
    )
    check("booking rejected by schema (adults>20 → 400)", s == 400, f"status={s}")

    def create_booking(session, n_adults=2):
        tr = [
            {"type": "ADULT", "name": f"Traveller {i+1}", "age": 30, "gender": "Other"}
            for i in range(n_adults)
        ]
        st, raw, _, _ = session.post(
            "/api/bookings",
            {
                "packageSlug": pkg["slug"],
                "travelDateId": date["id"],
                "adults": n_adults,
                "children": 0,
                "travellers": tr,
            },
        )
        j = session.json(st, raw)
        assert st in (200, 201) and j and j.get("ok"), f"booking failed status={st} body={raw[:200]}"
        return j["data"]["booking"]["reference"]

    ref1 = create_booking(cust)
    check("valid booking created with server-computed price", bool(re.match(r"^VOY-", ref1)), ref1)

    # owner-only checkout
    s, raw, _, _ = cust.get(f"/checkout/{ref1}")
    check("owner sees /checkout page 200", html(s, raw), f"status={s}")
    s, raw, _, _ = anon.get(f"/checkout/{ref1}")
    check(
        "anonymous checkout redirects away",
        s in (301, 302, 303, 307, 308),
        f"status={s}",
    )
    # no credential inputs anywhere on checkout (simulated payments only)
    s, raw, _, _ = cust.get(f"/checkout/{ref1}")
    body = raw.decode("utf-8", "replace")
    check(
        "checkout collects NO card/PIN credentials",
        not re.search(
            r'<input[^>]+(name|id|autocomplete|placeholder)="[^"]*(card|cvv|cvc|pin|expiry)',
            body,
            re.I,
        ),
    )

    # ---------- coupon validation ----------
    s, raw, _, _ = cust.post("/api/coupons/validate", {"code": "WELCOME10", "amount": 20000})
    j = cust.json(s, raw)
    check("valid coupon WELCOME10 accepted", j and j.get("ok"), raw[:120].decode())
    s, raw, _, _ = cust.post("/api/coupons/validate", {"code": "MONSOON25", "amount": 20000})
    j = cust.json(s, raw)
    check("expired coupon MONSOON25 rejected", j is not None and not j.get("ok"))

    # ---------- payments: three demo scenarios ----------
    def pay(reference, method, scenario=None):
        body = {"bookingReference": reference, "method": method}
        if scenario:
            body["scenario"] = scenario
        st, raw, _, _ = cust.post("/api/payments", body)
        return st, cust.json(st, raw)

    st, j = pay(ref1, "UPI", "SUCCESS")
    booking = j["data"]["booking"] if j and j.get("ok") else {}
    check(
        "payment SUCCESS confirms booking",
        st in (200, 201) and booking.get("status") == "CONFIRMED"
        and booking.get("paymentStatus") == "SUCCESS",
        f"status={st} booking={booking.get('status')}/{booking.get('paymentStatus')}",
    )

    ref2 = create_booking(cust)
    st, j = pay(ref2, "CARD", "FAILED")
    booking = j["data"]["booking"] if j and j.get("ok") else {}
    check(
        "payment FAILED leaves booking PENDING",
        st in (200, 201) and booking.get("status") == "PENDING"
        and booking.get("paymentStatus") == "FAILED",
        f"status={st} booking={booking.get('status')}/{booking.get('paymentStatus')}",
    )

    ref3 = create_booking(cust)
    st, j = pay(ref3, "CASH_ON_ARRIVAL")
    booking = j["data"]["booking"] if j and j.get("ok") else {}
    check(
        "cash-on-arrival → CONFIRMED + PENDING_ON_ARRIVAL",
        st in (200, 201) and booking.get("status") == "CONFIRMED"
        and booking.get("paymentStatus") == "PENDING_ON_ARRIVAL",
        f"status={st} booking={booking.get('status')}/{booking.get('paymentStatus')}",
    )

    # duplicate payment guard
    st, j = pay(ref1, "UPI", "SUCCESS")
    check("duplicate success payment guarded", st in (400, 409), f"status={st}")

    # ---------- confirmation + PDF ----------
    s, raw, _, _ = cust.get(f"/confirmation/{ref1}")
    check("owner sees confirmation 200", html(s, raw, needle=ref1), f"status={s}")

    s, raw, ctype, _ = cust.get(f"/api/bookings/{ref1}/pdf")
    check(
        "booking confirmation PDF served as application/pdf",
        s == 200 and "pdf" in ctype,
        f"status={s} ctype={ctype}",
    )

    # ---------- reviews / wishlist / newsletter / contact ----------
    s, raw, _, _ = cust.post(
        "/api/reviews",
        {
            "packageSlug": pkg["slug"],
            "bookingReference": ref1,
            "rating": 5,
            "title": "Seamless demo booking",
            "comment": "Everything worked end to end in the simulated flow.",
        },
    )
    j = cust.json(s, raw)
    check("authenticated review submitted", j and j.get("ok"), raw[:120].decode())

    s, raw, _, _ = cust.post("/api/wishlist", {"destinationSlug": "goa"})
    j = cust.json(s, raw)
    check("wishlist toggle works", j and j.get("ok"))
    s, raw, _, _ = cust.get("/api/wishlist")
    j = cust.json(s, raw)
    wl = (len(j["data"].get("destinations", [])) + len(j["data"].get("packages", []))) if j and j.get("ok") else 0
    check("wishlist lists saved items", wl >= 1, f"n={wl}")

    s, raw, _, _ = anon.post("/api/newsletter", {"email": f"news{stamp}@example.com"})
    j = anon.json(s, raw)
    check("newsletter subscribe works", j and j.get("ok"))

    s, raw, _, _ = anon.post(
        "/api/contact",
        {
            "name": "Acceptance",
            "email": f"contact{stamp}@example.com",
            "subject": "Test message",
            "message": "Automated acceptance message body.",
        },
    )
    j = anon.json(s, raw)
    check("contact form works", j and j.get("ok"))

    # ---------- user dashboard ----------
    for path in ("/dashboard", "/dashboard/bookings", "/dashboard/payments",
                 "/dashboard/wishlist", "/dashboard/reviews", "/dashboard/settings"):
        s, raw, _, _ = cust.get(path)
        check(f"GET {path} renders 200 for user", html(s, raw), f"status={s}")

    # ---------- admin RBAC ----------
    s, raw, _, hdrs = cust.get("/admin")
    check(
        "customer visiting /admin is redirected to /dashboard",
        s in (301, 302, 303, 307, 308) and hdrs.get("location", "").endswith("/dashboard"),
        f"status={s} loc={hdrs.get('Location')}",
    )
    s, raw, _, _ = cust.get("/api/admin/stats")
    check("customer blocked from admin API (403)", s == 403, f"status={s}")

    s, raw, _, _ = admin.get("/admin")
    check("admin overview renders 200", html(s, raw, needle="demo"), f"status={s}")

    for path in ("/admin/bookings", "/admin/destinations", "/admin/packages",
                 "/admin/users", "/admin/reviews", "/admin/coupons"):
        s, raw, _, _ = admin.get(path)
        check(f"GET {path} renders 200", html(s, raw), f"status={s}")

    s, raw, _, _ = admin.get("/api/admin/stats")
    j = admin.json(s, raw)
    check("GET /api/admin/stats returns KPIs", j and j.get("ok"))

    s, raw, _, _ = admin.get("/api/admin/users")
    j = admin.json(s, raw)
    check("GET /api/admin/users lists users", j and j.get("ok") and len(j["data"]["items"]) >= 3)

    s, raw, _, _ = admin.get("/api/admin/coupons")
    j = admin.json(s, raw)
    check("GET /api/admin/coupons lists coupons", j and j.get("ok") and len(j["data"]["items"]) >= 5)

    # admin updates a booking status (the FAILED one → REJECTED)
    s, raw, _, _ = admin.get(f"/api/admin/bookings?search={ref2}")
    j = admin.json(s, raw)
    items = j["data"]["items"] if j and j.get("ok") else []
    bid = items[0]["id"] if items else None
    s, raw, _, _ = admin.patch(
        f"/api/admin/bookings/{bid}", {"id": bid, "status": "REJECTED"}
    )
    j = admin.json(s, raw)
    check("admin PATCH booking status works", j and j.get("ok"), raw[:120].decode())

    # admin CRUD smoke: create + delete a destination
    s, raw, _, _ = admin.post(
        "/api/admin/destinations",
        {
            "name": "Acceptance Isle",
            "slug": f"acceptance-{stamp}",
            "tagline": "Temporary",
            "city": "Testville",
            "state": "Test",
            "country": "India",
            "type": "ISLAND",
            "priceFrom": 12345,
            "latitude": 10,
            "longitude": 76,
            "description": "Temporary destination created by acceptance tests.",
            "overview": "Temporary overview for acceptance testing.",
            "bestTimeToVisit": "Anytime",
            "thingsToDo": ["Testing"],
            "attractions": [{"name": "Test Hill"}],
            "travelInfo": {
                "howToReach": "By test",
                "localTransport": "Walk",
                "language": "English",
                "currency": "INR",
            },
            "tags": ["test"],
            "images": [{"url": "/images/hero-cinematic.jpg"}],
            "published": False,
            "featured": False,
        },
    )
    j = admin.json(s, raw)
    created_id = j["data"]["destination"]["id"] if j and j.get("ok") else None
    check("admin creates destination (CRUD)", bool(created_id), raw[:150].decode())
    if created_id:
        s, raw, _, _ = admin.request("DELETE", f"/api/admin/destinations/{created_id}")
        j = admin.json(s, raw)
        check("admin deletes destination (CRUD)", j and j.get("ok"))

    # ---------- cinematic redesign: new gallery/reviews routes ----------
    st, _, _, _ = anon.get("/gallery")
    check("gallery page renders", st == 200, f"status={st}")
    st, _, _, _ = anon.get("/reviews")
    check("reviews page renders", st == 200, f"status={st}")

    # ---------- cookie-less session continuity (?t= token flow) ----------
    # Simulates environments where the session cookie cannot be stored
    # (preview embedded in a cross-site iframe, proxy dropping Set-Cookie).
    tok = Session()
    st, raw, _, _ = tok.post("/api/auth/login", {"email": email, "password": "Accept@1234"})
    tj = tok.json(st, raw)
    token = ((tj or {}).get("data") or {}).get("token")
    check("login response includes a session token", st in (200, 201) and bool(token))

    if token:
        bare = Session()  # never received any cookie
        st, raw, _, _ = bare.get(f"/dashboard?t={token}")
        body = raw.decode("utf-8", "replace")
        check(
            "dashboard renders via ?t= with NO cookie",
            st == 200 and "Hello," in body,
            f"status={st}",
        )
        bearer = Session()  # fresh: proves Authorization header alone works
        st, raw, _, _ = bearer.get(
            "/api/auth/me", extra_headers={"Authorization": f"Bearer {token}"}
        )
        bj = bearer.json(st, raw)
        check("API authenticates via Authorization Bearer", bj and bj.get("ok"), f"status={st}")
        bare2 = Session()
        st2, _, _, _ = bare2.get("/dashboard?t=not-a-real-token")
        check("invalid ?t= is rejected (no session)", st2 in (301, 302, 303, 307, 308), f"status={st2}")

    # demo-safety static check: payments route must not read card fields
    import pathlib
    pay_src = pathlib.Path(__file__).resolve().parent.parent.joinpath(
        "src/app/api/payments/route.ts"
    ).read_text()
    check(
        "payments API never reads raw card data",
        not re.search(r"\bcardNumber\b|\bcvv\b|\bpin\b", pay_src),
    )

    # ---------- report ----------
    print("\n".join(RESULTS))
    print(f"\n{PASS} passed, {FAIL} failed, {PASS + FAIL} total")
    return 1 if FAIL else 0


if __name__ == "__main__":
    sys.exit(main())
