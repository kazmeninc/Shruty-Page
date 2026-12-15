/* Draws the pictures other apps show for this site, into public/:

     og-image.jpg          the card a chat or social app shows beside a shared link
     apple-touch-icon.png  the icon an iPhone puts on the home screen
     icon-192.png, icon-512.png   the same icon for Android (see site.webmanifest)

   Run it again whenever the hero changes, so the card keeps saying what the
   page says:

     npm run share-picture                    (the dev server must be running)
     npm run share-picture -- http://host/    (or name another copy of the site)

   The card is not drawn separately. It is the page's own hero, photographed at
   the size cards are shown, with the parts that mean nothing in a picture
   (the nav, the buttons, the small print) left out. The icon is cut from the
   desktop app's icon, so the site and the app wear the same one. Uses the
   Chrome already on this machine, as the tests do. */
import { chromium } from "playwright-core";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const site = process.argv[2] ?? "http://127.0.0.1:4321/";
const out = (name) => fileURLToPath(new URL(`../public/${name}`, import.meta.url));
// Handed to the page inside its own address: a blank page may not open files.
const appIconFile = new URL("../../Codebase/crates/shruty-core/icons/ios/AppIcon-512@2x.png", import.meta.url);
const appIcon = `data:image/png;base64,${(await readFile(appIconFile)).toString("base64")}`;

const browser = await chromium.launch({ channel: "chrome", headless: true });

// The card: 1200 by 630 is the size every app accepts.
{
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, reducedMotion: "reduce" });
  await page.goto(site, { waitUntil: "networkidle" });
  await page.addStyleTag({
    content: `
      .masthead-nav,.masthead-actions,.hero-cta,.hero-lede,.stat-strip,.skip-link,astro-dev-toolbar{display:none!important}
      /* A card is shown small, so the logo is drawn half as large again. */
      :root{--logo-word:40px;--logo-mark-w:38px;--logo-mark-h:44px;--logo-gap:13px}
      .masthead{--mh-bar:76px}
      .hero{--masthead-clear:104px}
      .hero .eyebrow{font-size:21px}
    `,
  });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(1200); // the hero's own entrance
  await page.screenshot({ path: out("og-image.jpg"), type: "jpeg", quality: 86 });
  await page.close();
}

// The icon. The app's icon is a cream tile with clear corners; a home screen
// wants a full square and rounds it itself. So the middle of the tile is cut
// out, centred on the mark, and laid on the tile's own cream.
for (const [name, size] of [["apple-touch-icon.png", 180], ["icon-192.png", 192], ["icon-512.png", 512]]) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  // In the 1024px icon the mark's middle is at (510, 531); 680px around it
  // stays inside the tile's rounded corners and leaves the mark about two
  // thirds of the square.
  const scale = size / 680;
  await page.setContent(`<body style="margin:0;background:#f1ede2">
    <div style="width:${size}px;height:${size}px;background:url('${appIcon}') ${-170 * scale}px ${-191 * scale}px / ${1024 * scale}px no-repeat"></div>
  </body>`);
  await page.evaluate(async (src) => {
    const picture = new Image();
    picture.src = src;
    await picture.decode();
  }, appIcon);
  await page.screenshot({ path: out(name) });
  await page.close();
}

await browser.close();
console.log("Drew og-image.jpg, apple-touch-icon.png, icon-192.png and icon-512.png in public/.");
