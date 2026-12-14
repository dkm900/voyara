/* DOM-level verification of the three reported fixes. */
import { chromium } from "playwright";

const BASE = "http://127.0.0.1:3000";
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
const bad = [];
page.on("response", (r) => {
  if (r.status() >= 400) bad.push(`${r.status()} ${r.url().slice(0, 120)}`);
});

// --- issue 1: hero slideshow must advance on desktop ---
await page.goto(BASE + "/", { waitUntil: "networkidle" });
const h1a = (await page.textContent("h1"))?.replace(/\s+/g, "");
await page.waitForTimeout(7500);
const h1b = (await page.textContent("h1"))?.replace(/\s+/g, "");
console.log(
  h1a && h1b && h1a !== h1b
    ? `PASS slideshow advances: "${h1a}" → "${h1b}"`
    : `FAIL slideshow static: "${h1a}" vs "${h1b}"`,
);

// --- issue 3: map tiles + marker on desktop ---
await page.goto(BASE + "/destinations/ladakh", { waitUntil: "networkidle" });
const mapEl = page.locator("[aria-label^='Interactive map']").first();
await mapEl.scrollIntoViewIfNeeded();
await page.waitForTimeout(3500);
const mapInfo = await page.evaluate(() => {
  const holder = document.querySelector("[aria-label^='Interactive map']");
  if (!holder) return { found: false };
  const tiles = [...holder.querySelectorAll("img.leaflet-tile")];
  const marker = holder.querySelector(".leaflet-marker-icon");
  const r = holder.getBoundingClientRect();
  return {
    found: true,
    w: Math.round(r.width),
    h: Math.round(r.height),
    tiles: tiles.length,
    tilesLoaded: tiles.filter((i) => i.complete && i.naturalWidth > 0).length,
    markerSrc: marker?.getAttribute("src") ?? null,
    markerVisible: !!marker && marker.getBoundingClientRect().width > 0,
  };
});
console.log("map:", JSON.stringify(mapInfo));
console.log(
  mapInfo.found && mapInfo.tilesLoaded >= 4 && mapInfo.markerVisible
    ? "PASS map renders tiles + marker"
    : "FAIL map incomplete",
);

// marker icon must be the bundled path (200)
if (mapInfo.markerSrc) {
  const r2 = await page.request.get(BASE + mapInfo.markerSrc);
  console.log(r2.status() === 200 ? "PASS marker asset" : `FAIL marker ${r2.status()}`);
}

// --- issue 2: fresh signup → booking → dashboard lists it ---
const email = `vf+${Date.now()}@example.com`;
await page.goto(BASE + "/register", { waitUntil: "networkidle" });
await page.fill('input[placeholder="Aarav Sharma"]', "Verify Fix");
await page.fill('input[type="email"]', email);
await page.fill('input[type="password"]', "Verify@123");
const phone = page.locator('input[placeholder="98765 43210"]');
if (await phone.count()) await phone.fill("9222222222");
await page.click('button[type="submit"]');
await page.waitForURL(/dashboard/, { timeout: 15000 });
const booking = await page.evaluate(async () => {
  const pk = await fetch("/api/packages?limit=1").then((r) => r.json());
  const slug = (pk.data.items ?? pk.data)[0].slug;
  const det = await fetch(`/api/packages/${slug}`).then((r) => r.json());
  const date = det.data.package.dates.find((d) => d.seatsLeft >= 4);
  const res = await fetch("/api/bookings", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      packageSlug: slug, travelDateId: date.id, adults: 2, children: 0,
      travellers: [
        { name: "Verify Fix", age: 31, type: "ADULT" },
        { name: "Verify Two", age: 29, type: "ADULT" },
      ],
    }),
  });
  const j = await res.json();
  return j.data?.booking?.reference;
});
console.log("booking created:", booking);
await page.goto(BASE + "/dashboard/bookings", { waitUntil: "networkidle" });
await page.waitForTimeout(1200);
const listed = (await page.textContent("body")).includes(booking);
console.log(listed ? "PASS bookings listed" : "FAIL bookings missing");

console.log("4xx during run:", bad.length ? bad : "none");
await browser.close();
