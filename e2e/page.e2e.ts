import { MOVEMENTS, expect, test } from "./landing";

/* Journeys 1, 2, 4, 5 and 16: the page loads cleanly and privately, its links
   go where they say, it says only what the app does, and a link to it shared
   in a chat or saved to a home screen arrives with a picture and a name. */

test.describe("loading", () => {
  test("the page loads with no errors and asks no other site for anything", async ({ landing, baseURL }) => {
    await landing.readToTheEnd();
    expect(landing.problems).toEqual([]);
    const elsewhere = landing.requests.filter((url) => !url.startsWith(baseURL!) && !url.startsWith("data:") && !url.startsWith("blob:"));
    expect(elsewhere).toEqual([]);
  });

  test("it has a title, a description and one main heading", async ({ landing }) => {
    await expect(landing.page).toHaveTitle(/Shruty/);
    await expect(landing.page.locator('meta[name="description"]')).toHaveAttribute("content", /dictation/);
    await expect(landing.page.getByRole("heading", { level: 1 })).toHaveCount(1);
    await expect(landing.page.getByRole("heading", { level: 1 })).toContainText("Say it.");
  });

  test("the typeface is served by the site itself", async ({ landing, baseURL }) => {
    await landing.readToTheEnd();
    const fonts = landing.requests.filter((url) => url.endsWith(".woff2"));
    expect(fonts.length).toBeGreaterThan(0);
    expect(fonts.every((url) => url.startsWith(baseURL!))).toBe(true);
    expect(await landing.page.evaluate(() => document.fonts.check("300 16px Outfit"))).toBe(true);
  });
});

test.describe("shared in a chat, saved to a home screen", () => {
  // The page may name its pictures by a whole address once it is published.
  // Whatever the address, the file must be in this build.
  const inThisBuild = (address: string, baseURL: string) => new URL(new URL(address, baseURL).pathname, baseURL).href;

  test("a shared link carries a title, a description and a picture of the size previews use", async ({ landing, baseURL }) => {
    const tag = (name: string) => landing.page.locator(`meta[property="og:${name}"]`);
    await expect(tag("title")).toHaveAttribute("content", /Shruty/);
    await expect(tag("description")).toHaveAttribute("content", /dictation/);
    await expect(landing.page.locator('meta[name="twitter:card"]')).toHaveAttribute("content", "summary_large_image");
    // For anyone who cannot see the picture, what it shows, headline included.
    await expect(tag("image:alt")).toHaveAttribute("content", /Say it\. It’s written\./);

    const address = inThisBuild((await tag("image").getAttribute("content"))!, baseURL!);
    const file = await landing.page.request.get(address);
    expect(file.status()).toBe(200);
    expect(file.headers()["content-type"]).toMatch(/^image\/(jpeg|png)/);
    expect(await landing.sizeOfPicture(address)).toEqual({ width: 1200, height: 630 });
    await expect(tag("image:width")).toHaveAttribute("content", "1200");
    await expect(tag("image:height")).toHaveAttribute("content", "630");
  });

  test("the page's own address is given in full, or not at all", async ({ landing }) => {
    // The site's address comes from SITE_URL when the site is built. With
    // one, the page names itself and its picture by whole addresses on that
    // site; without one it must not make an address up.
    const own = landing.page.locator('link[rel="canonical"]');
    const shared = landing.page.locator('meta[property="og:url"]');
    const twitterPicture = landing.page.locator('meta[name="twitter:image"]');
    const picture = (await landing.page.locator('meta[property="og:image"]').getAttribute("content"))!;

    if ((await own.count()) === 0) {
      await expect(shared).toHaveCount(0);
      await expect(twitterPicture).toHaveCount(0);
      expect(picture).toBe("/og-image.jpg");
      return;
    }
    const address = new URL((await own.getAttribute("href"))!);
    await expect(shared).toHaveAttribute("content", address.href);
    expect(new URL(picture).origin).toBe(address.origin);
    await expect(twitterPicture).toHaveAttribute("content", picture);
  });

  test("a home screen is given the site's own icon and name", async ({ landing, baseURL }) => {
    const iphone = await landing.page.locator('link[rel="apple-touch-icon"]').getAttribute("href");
    expect(await landing.sizeOfPicture(inThisBuild(iphone!, baseURL!))).toEqual({ width: 180, height: 180 });

    const listAt = inThisBuild((await landing.page.locator('link[rel="manifest"]').getAttribute("href"))!, baseURL!);
    const list = await (await landing.page.request.get(listAt)).json();
    expect(list.name).toBe("Shruty");
    expect(list.icons.length).toBeGreaterThanOrEqual(2);
    for (const icon of list.icons) {
      const [width, height] = icon.sizes.split("x").map(Number);
      expect(await landing.sizeOfPicture(inThisBuild(icon.src, listAt)), icon.src).toEqual({ width, height });
    }
  });
});

test.describe("finding your way", () => {
  for (const movement of MOVEMENTS) {
    test(`“${movement.name}” in the nav goes to its section and is marked as current`, async ({ landing }) => {
      const link = landing.nav.getByRole("link", { name: movement.name, exact: true });
      await link.click();
      await expect(landing.section(movement.heading).getByRole("heading", { level: 2 })).toBeInViewport();
      await expect(link).toHaveAttribute("aria-current", "location");
      await expect(landing.page).toHaveURL(new RegExp(`#${movement.id}$`));
    });
  }

  test("“See how it works” leads to the first section", async ({ landing }) => {
    await landing.hero.getByRole("link", { name: "See how it works" }).click();
    await expect(landing.section(MOVEMENTS[0].heading).getByRole("heading", { level: 2 })).toBeInViewport();
  });

  test("“Download” leads to the builds", async ({ landing }) => {
    await landing.page.getByRole("banner").getByRole("link", { name: "Download" }).click();
    await expect(landing.shelf).toBeInViewport();
  });

  test("a keyboard user can skip straight to the page's content", async ({ landing }) => {
    await landing.page.keyboard.press("Tab");
    const skip = landing.page.getByRole("link", { name: "Skip to the page" });
    await expect(skip).toBeFocused();
    await skip.press("Enter");
    await expect(landing.page).toHaveURL(/#main$/);
  });
});

test.describe("what the page claims", () => {
  test("the hero shows a spoken sentence typed at the cursor", async ({ landing }) => {
    await expect(landing.hero.getByRole("figure")).toContainText("Typed at the cursor");
    await expect(landing.hero.getByRole("figure")).toContainText("Running ten minutes late, start without me.");
  });

  test("the four facts under the hero say only what is always true", async ({ landing }) => {
    const facts = landing.hero.getByRole("definition");
    await expect(facts).toHaveText(["One key, global", "Detected for you", "Local Whisper, or your endpoint", "None required"]);
    // Claims that hold only with one model, or name one engine as if the only one.
    await expect(landing.hero).not.toContainText("99");
  });

  test("each section opens under its name, its meaning and a flourish", async ({ landing }) => {
    for (const movement of MOVEMENTS) {
      const section = landing.section(movement.heading);
      await expect(section).toContainText(movement.name);
      await expect(section).toContainText(movement.gloss);
    }
    // One flourish before each section and one after the last.
    await expect(landing.page.locator(".movement-rule img")).toHaveCount(MOVEMENTS.length + 1);
  });

  test("the four notes beside Kosha's message match the four marks in it", async ({ landing }) => {
    const kosha = landing.section(MOVEMENTS[1].heading);
    await expect(kosha.locator("sup")).toHaveText(["1", "2", "3", "4"]);
    await expect(kosha.getByRole("listitem")).toHaveCount(4);
    await expect(kosha.getByRole("listitem").first()).toContainText("Nothing is added until you say so.");
  });

  test("what needs a connected model says so", async ({ landing }) => {
    const smriti = landing.section(MOVEMENTS[2].heading);
    await expect(smriti).toContainText("Topics, decisions and follow-through — when you connect a model.");
    await expect(smriti).toContainText("ask questions when you connect a model");
    await expect(landing.section(MOVEMENTS[0].heading)).toContainText("when you connect a model");
  });

  test("the promise names where transcription runs, keys, data and models", async ({ landing }) => {
    const promise = landing.section(/What happens/);
    await expect(promise.getByRole("term")).toHaveText(["Transcription", "Your keys", "Your data", "Your models"]);
    await expect(promise).toContainText("Local Whisper on your machine, or an endpoint you name.");
  });
});
