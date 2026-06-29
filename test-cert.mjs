import puppeteer from "puppeteer-core";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const chrome = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const browser = await puppeteer.launch({
  executablePath: chrome,
  headless: true,
  args: ["--no-sandbox"],
});
const page = await browser.newPage();
const errors = [];
page.on("pageerror", (err) => errors.push(err.message));

await page.goto("http://localhost/pj_portfolio/", { waitUntil: "networkidle0" });
await page.evaluate(() => document.getElementById("certifications")?.scrollIntoView());

const click = async (selector) => {
  await page.evaluate((sel) => document.querySelector(sel)?.click(), selector);
};

const state = async () =>
  page.evaluate(() => {
    const lb = document.getElementById("cert-lightbox");
    return {
      hidden: lb?.hasAttribute("hidden"),
      isOpen: lb?.classList.contains("is-open"),
      display: lb ? getComputedStyle(lb).display : null,
      title: document.getElementById("cert-lightbox-title")?.textContent || "",
    };
  });

const before = await state();
await click("#cert-open-btn");
await sleep(150);
const afterBtn = await state();
await click("#cert-open");
await sleep(150);
const afterPreview = await state();

console.log(JSON.stringify({ errors, before, afterBtn, afterPreview }, null, 2));
await browser.close();
