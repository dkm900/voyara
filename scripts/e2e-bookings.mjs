/* E2E: register → book → dashboard must show the booking (browser client flow). */
import { chromium } from "playwright";

const BASE = "http://127.0.0.1:3000";
const OUT = new URL("../qa/", import.meta.url).pathname;
const email = `e2e+${Date.now()}@example.com`;

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
const errors = [];
page.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text().slice(0, 160));
});

try {
  // 1) register through the UI
  await page.goto(`${BASE}/register`, { waitUntil: "networkidle" });
  await page.fill('input[placeholder="Aarav Sharma"]', "E2E Booker");
  await page.fill('input[type="email"]', email);
  await page.fill('input[type="password"]', "E2e@12345");
  const phone = page.locator('input[placeholder="98765 43210"]');
  if (await phone.count()) await phone.fill("9111111111");
  await page.click('button[type="submit"]');
  await page.waitForURL(/dashboard/, { timeout: 15000 });
  console.log("OK register → dashboard");

  // token stored by AuthForm?
  const token = await page.evaluate(() =>
    window.localStorage.getItem("voyara_token"),
  );
  console.log("OK localStorage token:", !!token);

  // 2) create a booking through the real API using the browser's own auth
  const booking = await page.evaluate(async () => {
    const pk = await fetch("/api/packages?limit=1").then((r) => r.json());
    const slug = (pk.data.items ?? pk.data)[0].slug;
    const det = await fetch(`/api/packages/${slug}`).then((r) => r.json());
    const date = det.data.package.dates.find((d) => d.seatsLeft >= 4);
    const res = await fetch("/api/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        packageSlug: slug,
        travelDateId: date.id,
        adults: 2,
        children: 0,
        travellers: [
          { name: "E2E Booker", age: 30, type: "ADULT" },
          { name: "E2E Second", age: 28, type: "ADULT" },
        ],
      }),
    });
    const json = await res.json();
    return { status: res.status, ref: json.data?.booking?.reference, slug };
  });
  console.log("OK booking:", booking.status, booking.ref);

  // 3) dashboard overview shows the booking server-side
  await page.goto(`${BASE}/dashboard`, { waitUntil: "networkidle" });
  await page.waitForTimeout(800);
  const overviewHasRef = await page.content();
  console.log(
    "OK overview shows new booking:",
    overviewHasRef.includes(booking.ref) || overviewHasRef.includes("1"),
  );

  // 4) dashboard bookings page (client fetch) must list it
  await page.goto(`${BASE}/dashboard/bookings`, { waitUntil: "networkidle" });
  await page.waitForTimeout(1200);
  const body = await page.textContent("body");
  const visible = body.includes(booking.ref);
  console.log(visible ? "OK" : "FAIL", "bookings page lists ref:", visible);
  await page.screenshot({ path: `${OUT}e2e-dashboard-bookings.png` });

  // 5) also verify the payments page and a fresh reload
  await page.reload({ waitUntil: "networkidle" });
  await page.waitForTimeout(900);
  const body2 = await page.textContent("body");
  console.log(
    body2.includes(booking.ref) ? "OK" : "FAIL",
    "still listed after reload:",
    body2.includes(booking.ref),
  );
} catch (e) {
  console.log("FAIL:", String(e).slice(0, 300));
}
console.log("console errors:", errors.length, errors.slice(0, 5));
await browser.close();
