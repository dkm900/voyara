/* Visual QA: screenshot key pages for design review. */
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const BASE = "http://127.0.0.1:3000";
const OUT = new URL("../qa/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });

const shots = [
  { name: "home-hero", url: "/", vp: { width: 1440, height: 900 } },
  { name: "home-full", url: "/", vp: { width: 1440, height: 900 }, full: true },
  { name: "home-mobile", url: "/", vp: { width: 390, height: 844 } },
  { name: "destinations", url: "/destinations", vp: { width: 1440, height: 900 } },
  { name: "explore", url: "/explore", vp: { width: 1440, height: 900 } },
  { name: "gallery", url: "/gallery", vp: { width: 1440, height: 900 }, full: true },
  { name: "reviews", url: "/reviews", vp: { width: 1440, height: 900 } },
  { name: "login", url: "/login", vp: { width: 1440, height: 900 } },
  { name: "contact", url: "/contact", vp: { width: 1440, height: 900 } },
  {
    name: "destination-detail",
    url: "/destinations/ladakh",
    vp: { width: 1440, height: 900 },
    full: true,
  },
  {
    name: "package-detail",
    url: "/packages/kerala-backwaters-spice-trails",
    vp: { width: 1440, height: 900 },
    full: true,
  },
];

const browser = await chromium.launch({
  executablePath: process.env.QA_CHROMIUM || undefined,
});
const errors = [];
for (const s of shots) {
  const ctx = await browser.newContext({
    viewport: s.vp,
    deviceScaleFactor: 1,
  });
  const page = await ctx.newPage();
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(`${s.name}: ${m.text().slice(0, 200)}`);
  });
  page.on("pageerror", (e) => errors.push(`${s.name}: ${String(e).slice(0, 200)}`));
  try {
    await page.goto(BASE + s.url, { waitUntil: "networkidle", timeout: 30000 });
    await page.waitForTimeout(800);
    // scroll through the page so IntersectionObserver reveals fire
    await page.evaluate(async () => {
      // html has scroll-behavior: smooth — force instant jumps for QA
      const root = document.documentElement;
      const prev = root.style.scrollBehavior;
      root.style.scrollBehavior = "auto";
      const h = document.body.scrollHeight;
      for (let y = 0; y < h; y += 500) {
        window.scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 140));
      }
      window.scrollTo(0, 0);
      await new Promise((r) => setTimeout(r, 400));
      root.style.scrollBehavior = prev;
    });
    await page.waitForTimeout(900);
    await page.screenshot({ path: `${OUT}${s.name}.png`, fullPage: !!s.full });
    console.log(`OK ${s.name}`);
  } catch (e) {
    console.log(`FAIL ${s.name}: ${String(e).slice(0, 160)}`);
  }
  await ctx.close();
}
await browser.close();
console.log("console errors:", errors.length);
for (const e of errors.slice(0, 12)) console.log("  ", e);

/* Authed shots: sign in as the demo customer, then capture dashboard + checkout. */
async function authedShots() {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  try {
    await page.goto(BASE + "/login", { waitUntil: "networkidle" });
    await page.fill('input[type="email"]', "arjun@example.com");
    await page.fill('input[type="password"]', "Travel@123");
    await page.click('button[type="submit"]');
    await page.waitForURL(/dashboard/, { timeout: 15000 });
    await page.waitForTimeout(1500);
    for (const [name, url] of [
      ["dashboard", "/dashboard"],
      ["dashboard-bookings", "/dashboard/bookings"],
      ["checkout-demo", "/checkout/VOY-DEMO-0001"],
    ]) {
      await page.goto(BASE + url, { waitUntil: "networkidle" });
      await page.waitForTimeout(900);
      await page.screenshot({ path: `${OUT}${name}.png` });
      console.log(`OK ${name}`);
    }
  } catch (e) {
    console.log(`FAIL authed: ${String(e).slice(0, 200)}`);
  }
  await browser.close();
}
await authedShots();
