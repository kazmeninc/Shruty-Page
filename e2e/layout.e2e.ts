import { MOVEMENTS, expect, test } from "./landing";

/* Journeys 6, 7 and 8: the hero and the fan of kept conversations hold
   together at every size, and the page still reads without scripts and
   without motion. */

const SIZES = [
  { name: "wide desktop", width: 1920, height: 1080 },
  { name: "laptop", width: 1440, height: 900 },
  { name: "short laptop", width: 1280, height: 720 },
  { name: "tablet, upright", width: 768, height: 1024 },
  { name: "phone", width: 390, height: 844 },
  { name: "common small phone", width: 360, height: 640 },
  { name: "narrow phone", width: 346, height: 700 },
  { name: "narrower phone", width: 334, height: 700 },
  { name: "smallest phone", width: 320, height: 568 },
  { name: "phone held sideways", width: 844, height: 390 },
  { name: "small phone held sideways", width: 667, height: 375 },
];

type Box = { left: number; right: number; top: number; bottom: number };
const overlap = (a: Box, b: Box) => a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1;

test.describe("the hero at every size", () => {
  for (const size of SIZES) {
    test.describe(size.name, () => {
      test.use({ viewport: { width: size.width, height: size.height } });

      test("the typed line clears the masthead, the words and the strip", async ({ landing }) => {
        const hero = await landing.heroGeometry();
        expect(hero.sidewaysOverflow).toBeLessThanOrEqual(0);
        expect(overlap(hero.field, hero.topRow), "typed line over the top row").toBe(false);
        expect(overlap(hero.field, hero.words), "typed line over the headline and paragraph").toBe(false);
        expect(overlap(hero.field, hero.strip), "typed line over the stat strip").toBe(false);
        expect(hero.field.top, "typed line under the masthead").toBeGreaterThanOrEqual(hero.masthead.bottom);
        expect(hero.field.left).toBeGreaterThanOrEqual(0);
        expect(hero.field.right).toBeLessThanOrEqual(size.width);
      });

      test("the bubbles lead to the typed line", async ({ landing }) => {
        const hero = await landing.heroGeometry();
        // On a phone the bubbles rise to the line's foot; wider, to its near edge.
        expect(hero.bubbles).toHaveLength(3);
        for (const bubble of hero.bubbles) {
          if (size.width <= 600) {
            expect(Math.abs(bubble.y - hero.field.bottom)).toBeLessThan(40);
            expect(bubble.x).toBeGreaterThan(hero.field.left);
            expect(bubble.x).toBeLessThan(hero.field.right);
          } else {
            expect(hero.field.left - bubble.x).toBeGreaterThan(0);
            expect(hero.field.left - bubble.x).toBeLessThan(50);
            expect(bubble.y).toBeGreaterThan(hero.field.top - 30);
            expect(bubble.y).toBeLessThan(hero.field.bottom + 30);
          }
        }
      });

      test("nothing on the page runs off the side", async ({ landing }) => {
        await landing.readToTheEnd();
        expect(await landing.page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
      });

      test("every kept conversation's title and day can be read whole", async ({ landing }) => {
        await landing.page.evaluate(() => document.fonts.ready);
        expect(await landing.coveredCardWords(), "words under another card").toEqual([]);
      });
    });
  }
});

test.describe("without scripts", () => {
  test.use({ javaScriptEnabled: false });

  test("every section can still be read", async ({ landing }) => {
    for (const movement of MOVEMENTS) {
      const heading = landing.section(movement.heading).getByRole("heading", { level: 2 });
      await heading.scrollIntoViewIfNeeded();
      await expect(heading).toBeVisible();
      await expect(landing.section(movement.heading)).toHaveCSS("opacity", "1");
    }
    await expect(landing.nav.getByRole("link")).toHaveCount(3);
    await expect(landing.shelf.getByRole("button")).toHaveCount(6);
  });
});

test.describe("with motion turned down", () => {
  test.use({ reducedMotion: "reduce" });

  test("the caret and the bubbles keep still", async ({ landing }) => {
    await expect(landing.page.locator(".hero-caret")).toHaveCSS("animation-name", "none");
    for (const bubble of await landing.page.locator(".hero-bub").all()) {
      await expect(bubble).toHaveCSS("animation-name", "none");
    }
  });
});
