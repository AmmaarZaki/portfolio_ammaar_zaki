// Writes the link-preview image and the PNG icons into web/public (spec §3.6):
//   preview-face.png (400×400) from preview-face.html, and favicon.png (32 px) and
//   apple-touch-icon.png (180 px) from web/public/favicon.svg.
// Run from the repo root after `npm ci` in web/:  node tools/og-image/render.mjs
// Commit the three PNGs it writes.
import { createRequire } from "node:module";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const web = resolve(here, "../../web");
const out = (name) => resolve(web, "public", name);
// Playwright is a dev dependency of the web app; borrow it from there.
const { chromium } = createRequire(resolve(web, "package.json"))(
  "@playwright/test",
);

const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 400, height: 400 },
  });
  await page.goto(pathToFileURL(resolve(here, "preview-face.html")).href);
  await page.locator("img").evaluate((img) => img.decode());
  await page.screenshot({ path: out("preview-face.png") });

  const svg = await readFile(out("favicon.svg"), "utf8");
  // iOS rounds the touch icon itself and fills transparent corners with black, so that one is
  // drawn on a full accent-blue square.
  for (const [name, size, background] of [
    ["favicon.png", 32, "transparent"],
    ["apple-touch-icon.png", 180, "#8aa6ff"],
  ]) {
    const icon = await browser.newPage({
      viewport: { width: size, height: size },
    });
    await icon.setContent(
      `<style>html,body{margin:0;background:${background}}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`,
    );
    await icon.screenshot({ path: out(name), omitBackground: true });
    console.log(`Wrote web/public/${name}`);
  }
  console.log("Wrote web/public/preview-face.png");
} finally {
  await browser.close();
}
