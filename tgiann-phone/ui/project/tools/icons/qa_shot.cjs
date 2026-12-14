const path = require("path");

const playwrightPath =
  process.env.PLAYWRIGHT_PATH ||
  "C:/Users/burak/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright";
const { chromium } = require(playwrightPath);

(async () => {
  const [page, out] = process.argv.slice(2);
  const browser = await chromium.launch();
  const tab = await browser.newPage({ viewport: { width: 1300, height: 800 } });
  await tab.goto("file:///" + path.resolve(page).replace(/\\/g, "/"));
  await tab.waitForLoadState("networkidle");
  await tab.screenshot({ path: out, fullPage: true });
  await browser.close();
})();
