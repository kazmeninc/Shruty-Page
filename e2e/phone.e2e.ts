import { MOVEMENTS, expect, test } from "./landing";

/* Journeys 9 to 15: the page on a phone, in the hand.

    9. Finding your way by touch: the top bar's links, a shared link, Back.
   10. Choosing a build by touch.
   11. Turning the phone.
   12. A bad connection: pictures that never arrive, a page that loads slowly.
   13. Reading it your way: dark mode asked for, wider text spacing, a screen reader.
   14. Small ornaments keep out of the way of the words, and the words can be read.
   15. In the hand: every target answers to a thumb, nothing stays lit after a
       tap, the small print is large enough, and the page holds sideways.

   A defect that is known and not yet fixed is marked `test.fail` with its
   reason: the test says what should be true, and reports it when it becomes
   so. There are none at present.

   The carets, the painted sprig and the bar's blank ground have no name a
   screen reader announces, so they are found by the page's own class names. */

const PHONE = { visitor: "iphone" as const, hasTouch: true, isMobile: true };
// Contrast is measured from the picture on screen, and thin letters only show
// their true colour when drawn sharp: three pixels to the point, as on most
// phones. Used only where contrast is measured, because it is slow to draw.
const SHARP = { ...PHONE, deviceScaleFactor: 3 };
const UPRIGHT = { width: 390, height: 844 };

test.describe("finding your way on a phone", () => {
  test.use({ ...PHONE, viewport: UPRIGHT });

  for (const movement of MOVEMENTS) {
    test(`tapping ${movement.name} in the top bar brings its heading into view, clear of the bar`, async ({ landing }) => {
      const heading = landing.section(movement.heading).getByRole("heading", { level: 2 });
      const arrived = landing.untilScrolled();
      await landing.nav.getByRole("link", { name: movement.name }).tap();
      await arrived;

      const gap = await landing.belowBar(heading);
      expect(gap, "heading below the top bar").toBeGreaterThan(0);
      expect(gap, "heading in the upper half of the screen").toBeLessThan(UPRIGHT.height / 2);
    });

    test(`a shared link to ${movement.name} opens on that section`, async ({ landing }) => {
      // Leave the page first, so this is an arrival and not a jump within it.
      await landing.page.goto("about:blank");
      await landing.page.goto(`/#${movement.id}`);

      const heading = landing.section(movement.heading).getByRole("heading", { level: 2 });
      await expect(heading).toBeInViewport();
      await expect.poll(() => landing.belowBar(heading), "heading below the top bar").toBeGreaterThan(0);
      await expect(landing.nav.getByRole("link", { name: movement.name })).toHaveAttribute("aria-current", "location");
    });
  }

  test("tapping Download in the top bar brings the builds' heading into view", async ({ landing }) => {
    const arrived = landing.untilScrolled();
    await landing.page.getByRole("banner").getByRole("link", { name: "Download" }).tap();
    await arrived;
    await expect(landing.download.getByRole("heading", { level: 2 })).toBeInViewport();
    await expect(landing.shelf).toBeInViewport();
  });

  test("Back returns to the section you came from", async ({ landing }) => {
    const kosha = landing.section(/A vocabulary that/).getByRole("heading", { level: 2 });
    for (const name of ["Kosha", "Smriti"]) {
      const arrived = landing.untilScrolled();
      await landing.nav.getByRole("link", { name }).tap();
      await arrived;
    }
    await expect(kosha).not.toBeInViewport();

    await landing.page.goBack();
    await expect(kosha).toBeInViewport();
    await expect(landing.nav.getByRole("link", { name: "Kosha" })).toHaveAttribute("aria-current", "location");
  });

  test("the logo takes you back to the top", async ({ landing }) => {
    await landing.readToTheEnd();
    const arrived = landing.untilScrolled();
    await landing.page.getByRole("banner").getByRole("link", { name: "Shruty home" }).tap();
    await arrived;
    await expect(landing.page.getByRole("heading", { level: 1 })).toBeInViewport();
  });
});

test.describe("choosing a build on a phone", () => {
  test.use({ ...PHONE, viewport: UPRIGHT });

  test("each build is a target a thumb can hit, and a tap picks it", async ({ landing }) => {
    for (const tile of await landing.shelf.getByRole("button").all()) {
      const box = (await tile.boundingBox())!;
      expect(Math.min(box.width, box.height), "tile's shorter side").toBeGreaterThanOrEqual(44);
    }

    await landing.build(/^Debian/).tap();
    await expect(landing.chosenBuild).toHaveCount(1);
    await expect(landing.chosenBuild).toHaveAccessibleName(/^Debian/);
    await expect(landing.download).toContainText("Debian build");
  });

  test("a screen reader hears each build as its name, its system and its file", async ({ landing }) => {
    await expect(landing.build(/^macOS/)).toHaveAccessibleName("macOS Apple silicon · macOS 12+ dmg");
    await expect(landing.build(/^Windows/)).toHaveAccessibleName("Windows x64 · Windows 10 or 11 exe");
    await expect(landing.build(/^Debian/)).toHaveAccessibleName("Debian amd64 deb");
  });
});

test.describe("turning the phone", () => {
  test.use({ ...PHONE, viewport: UPRIGHT });

  test("sideways in the middle of a section keeps your place and fits the screen", async ({ landing }) => {
    const heading = landing.section(/Conversations,/).getByRole("heading", { level: 2 });
    await heading.scrollIntoViewIfNeeded();
    await expect(heading).toBeInViewport();

    await landing.page.setViewportSize({ width: UPRIGHT.height, height: UPRIGHT.width });
    await expect(heading).toBeInViewport();
    expect(await landing.page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);

    await landing.page.setViewportSize(UPRIGHT);
    await expect(heading).toBeInViewport();
    expect(await landing.page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });
});

test.describe("on a bad connection", () => {
  test.use({ ...SHARP, viewport: UPRIGHT });

  test("the first screen can be read when no picture arrives", async ({ landing }) => {
    const page = landing.page;
    const network = await page.context().newCDPSession(page);
    await network.send("Network.setCacheDisabled", { cacheDisabled: true });
    await page.route(/\.(webp|png|jpe?g|avif)(\?.*)?$/i, (request) => request.abort());
    await page.reload();

    // The painting is gone; the colour under it must still carry the words.
    const heading = page.getByRole("heading", { level: 1 });
    await expect(heading).toBeVisible();
    expect(await landing.contrastOf(heading), "headline against the bare ground").toBeGreaterThanOrEqual(4.5);
    expect(
      await landing.contrastOf(landing.hero.getByText(/Shruty sits quietly/)),
      "opening paragraph against the bare ground",
    ).toBeGreaterThanOrEqual(4.5);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });

  test("nothing jumps while the page loads slowly", async ({ landing }) => {
    const page = landing.page;
    const network = await page.context().newCDPSession(page);
    await network.send("Network.enable");
    await network.send("Network.setCacheDisabled", { cacheDisabled: true });
    // About a weak mobile signal, on a phone four times slower than this machine.
    await network.send("Network.emulateNetworkConditions", {
      offline: false,
      latency: 150,
      downloadThroughput: (1600 * 1024) / 8,
      uploadThroughput: (750 * 1024) / 8,
    });
    await network.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    // Chrome reports every unexpected movement of what is on screen.
    await page.addInitScript(() => {
      const moved = { total: 0 };
      (window as unknown as { __moved: typeof moved }).__moved = moved;
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries() as unknown as { value: number; hadRecentInput: boolean }[]) {
          if (!entry.hadRecentInput) moved.total += entry.value;
        }
      }).observe({ type: "layout-shift", buffered: true });
    });

    await page.reload({ waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);
    const moved = await page.evaluate(() => (window as unknown as { __moved: { total: number } }).__moved.total);
    // 0.1 is the usual line between "stable" and "needs work".
    expect(moved, "layout shift while loading").toBeLessThan(0.1);
  });
});

test.describe("a phone that asks for dark mode", () => {
  test.use({ ...SHARP, viewport: UPRIGHT, colorScheme: "dark" });

  test("gets the page in its own colours, still readable", async ({ landing }) => {
    // The page has one palette. A browser must not darken half of it.
    const body = landing.page.locator("body");
    await expect(body).toHaveCSS("background-color", "rgb(244, 241, 233)");
    await expect(body).toHaveCSS("color", "rgb(25, 26, 19)");
    expect(
      await landing.contrastOf(landing.section(/A shortcut, then/).getByText(/Hold one key and speak/)),
    ).toBeGreaterThanOrEqual(4.5);
  });
});

test.describe("with wider text spacing, on the smallest phone", () => {
  test.use({ ...PHONE, viewport: { width: 320, height: 568 } });

  test("no words are cut off or pushed off the screen", async ({ landing }) => {
    // The spacing some readers set for themselves; pages are expected to survive it.
    await landing.page.addStyleTag({
      content: "*{line-height:1.5!important;letter-spacing:.12em!important;word-spacing:.16em!important}p{margin-bottom:2em!important}",
    });
    await landing.readToTheEnd();

    const trouble = await landing.page.evaluate(() => {
      const ownWords = (el: Element) =>
        [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent!.trim()).join(" ").trim();
      const shown = (el: Element) => {
        for (let p: Element | null = el; p; p = p.parentElement) {
          const style = getComputedStyle(p);
          if (style.display === "none" || style.visibility === "hidden" || Number(style.opacity) < 0.05) return false;
        }
        return el.getBoundingClientRect().width > 0;
      };
      const found: string[] = [];
      // The footer's moving line is meant to run off both sides.
      for (const el of document.querySelectorAll("body *:not(.marquee *)")) {
        const words = ownWords(el);
        if (!words || !shown(el) || el.closest('[aria-hidden="true"]')) continue;
        const style = getComputedStyle(el);
        const cut =
          (/(hidden|clip)/.test(style.overflowX) && el.scrollWidth > el.clientWidth + 1) ||
          (/(hidden|clip)/.test(style.overflowY) && el.scrollHeight > el.clientHeight + 1);
        const range = document.createRange();
        range.selectNodeContents(el);
        const box = range.getBoundingClientRect();
        if (cut || box.right > innerWidth + 1 || box.left < -1) found.push(words.slice(0, 40));
      }
      return found;
    });
    expect(trouble, "words cut off or off screen").toEqual([]);
    expect(await landing.page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });
});

test.describe("the page can be made larger", () => {
  test.use({ ...PHONE, viewport: UPRIGHT });

  test("pinching to zoom is allowed", async ({ landing }) => {
    // A viewport that forbids zooming locks out anyone who needs larger text.
    const viewport = await landing.page.locator('meta[name="viewport"]').getAttribute("content");
    expect(viewport).not.toMatch(/user-scalable\s*=\s*(no|0)/i);
    expect(viewport).not.toMatch(/maximum-scale\s*=\s*1(\.0)?\b/i);
  });
});

test.describe("words that must be readable on a phone", () => {
  test.use({ ...SHARP, viewport: UPRIGHT });

  test("the top bar's links stand out from the bar, over paper and over the dark builds section", async ({ landing }) => {
    const link = landing.nav.getByRole("link", { name: "Kosha" });

    // The bar crosses from one ground's colours to the next over a moment, so
    // each reading is taken again until the bar has arrived.
    await landing.section(/A shortcut, then/).getByRole("heading", { level: 2 }).scrollIntoViewIfNeeded();
    await expect(landing.nav.getByRole("link", { name: "Vani" })).toHaveAttribute("aria-current", "location");
    await expect.poll(() => landing.contrastOf(link), "over paper").toBeGreaterThanOrEqual(4.5);

    await landing.build(/^Arch/).scrollIntoViewIfNeeded();
    await expect.poll(() => landing.contrastOf(link), "over the builds section").toBeGreaterThanOrEqual(4.5);
  });

  test("the notes under each section stand out from the paper", async ({ landing }) => {
    const note = landing.section(/A shortcut, then/).getByText("One configurable key, global to the system.");
    expect(await landing.contrastOf(note)).toBeGreaterThanOrEqual(4.5);
  });

  test("the small labels on the painting's glass stand out from it", async ({ landing }) => {
    // The glass lets the painting's brighter patches through, behind some labels more than others.
    for (const label of await landing.hero.getByRole("term").all()) {
      expect.soft(await landing.contrastOf(label), await label.innerText()).toBeGreaterThanOrEqual(4.5);
    }
  });

  test("each section's name, and each speaker's initial, stands out from its ground", async ({ landing }) => {
    for (const movement of MOVEMENTS) {
      // The name and its meaning share a line; the name comes first and is what is measured.
      const name = landing.section(movement.heading).getByText(`${movement.name} ${movement.gloss}`);
      expect.soft(await landing.contrastOf(name), movement.name).toBeGreaterThanOrEqual(4.5);
    }
    const meeting = landing.section(/Conversations,/);
    for (const initial of ["A", "D", "M"]) {
      expect.soft(await landing.contrastOf(meeting.getByText(initial, { exact: true })), `initial ${initial}`).toBeGreaterThanOrEqual(4.5);
    }
  });
});

test.describe("the top bar over the dark builds section", () => {
  test.use({ ...PHONE, viewport: UPRIGHT });

  test("keeps the cream it has over the painting", async ({ landing }) => {
    // A blank patch of the bar, just left of the Download button.
    const patch = async () => {
      const button = (await landing.page.getByRole("banner").getByRole("link", { name: "Download" }).boundingBox())!;
      const picture = await landing.page.screenshot({
        clip: { x: button.x - 12, y: button.y + button.height / 2 - 3, width: 6, height: 6 },
      });
      return landing.page.evaluate(async (png) => {
        const bitmap = await createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob());
        const pen = new OffscreenCanvas(bitmap.width, bitmap.height).getContext("2d")!;
        pen.drawImage(bitmap, 0, 0);
        const pixels = pen.getImageData(0, 0, bitmap.width, bitmap.height).data;
        const mean = [0, 0, 0];
        for (let i = 0; i < pixels.length; i += 4) for (let c = 0; c < 3; c++) mean[c] += pixels[i + c] / (pixels.length / 4);
        return mean;
      }, picture.toString("base64"));
    };

    const overPainting = await patch();
    await landing.build(/^Arch/).evaluate((tile) => tile.scrollIntoView({ block: "center", behavior: "instant" }));
    // The bar may change colour over a moment: wait until two looks agree.
    let overBuilds = await patch();
    await expect
      .poll(async () => {
        const before = overBuilds;
        overBuilds = await patch();
        return overBuilds.every((shade, c) => Math.abs(shade - before[c]) < 0.5);
      }, { intervals: [150] })
      .toBe(true);

    for (let c = 0; c < 3; c++) {
      expect(Math.abs(overBuilds[c] - overPainting[c]), "difference in one colour channel, of 255").toBeLessThan(6);
    }
  });
});

test.describe("the typed line on the commonest Android width", () => {
  test.use({ ...PHONE, viewport: { width: 360, height: 800 } });

  test("the caret stays beside the words it follows", async ({ landing }) => {
    const gap = await landing.page.evaluate(() => {
      const line = document.querySelector(".hero-field p")!;
      const caret = line.querySelector(".hero-caret")!.getBoundingClientRect();
      const words = document.createRange();
      words.selectNodeContents(line.firstChild!);
      const rows = words.getClientRects();
      // How far below the last row of words the caret starts; negative when beside them.
      return caret.top - rows[rows.length - 1].bottom;
    });
    expect(gap, "caret below the last row of words").toBeLessThan(-4);
  });
});

test.describe("the vocabulary plate on the smallest phone", () => {
  test.use({ ...PHONE, viewport: { width: 320, height: 568 } });

  test("the painted sprig does not cross the plate's label", async ({ landing }) => {
    await landing.readToTheEnd();
    const label = landing.section(/A vocabulary that/).getByText("One take", { exact: true });
    await label.scrollIntoViewIfNeeded();
    const overlap = await label.evaluate((node) => {
      const words = document.createRange();
      words.selectNodeContents(node);
      const text = words.getBoundingClientRect();
      const sprig = document.querySelector(".keep-sprig")!.getBoundingClientRect();
      const across = Math.min(sprig.right, text.right) - Math.max(sprig.left, text.left);
      const down = Math.min(sprig.bottom, text.bottom) - Math.max(sprig.top, text.top);
      return across > 0 && down > 0 ? across : 0;
    });
    expect(overlap, "pixels of the label under the sprig").toBe(0);
  });
});

test.describe("every caret, at every phone width", () => {
  test.use({ ...PHONE, viewport: UPRIGHT });

  test("none is left blinking on a line of its own", async ({ landing }) => {
    // A caret wraps alone only at the few widths where its sentence fills the
    // line exactly, so every width is tried, two pixels at a time.
    await landing.page.evaluate(() => document.fonts.ready);
    const alone: string[] = [];
    for (let width = 320; width <= 430; width += 2) {
      await landing.page.setViewportSize({ width, height: UPRIGHT.height });
      const carets = await landing.page.evaluate(() => {
        const lastRow = (line: Element) => {
          const texts = document.createTreeWalker(line, NodeFilter.SHOW_TEXT);
          let last: Node | null = null;
          for (let node; (node = texts.nextNode()); ) if (node.textContent!.trim()) last = node;
          const words = document.createRange();
          words.selectNodeContents(last!);
          const rows = words.getClientRects();
          return rows[rows.length - 1];
        };
        // How far below its words' last row each caret starts; negative when beside them.
        const below = (line: string, caret: string) =>
          document.querySelector(caret)!.getBoundingClientRect().top - lastRow(document.querySelector(line)!).bottom;
        // The question's caret is drawn by its line's ::after, which cannot be
        // measured itself: alone on a line, it makes the line a row taller than its words.
        const question = document.querySelector(".ask-q")!;
        const words = document.createRange();
        words.selectNodeContents(question);
        const spare = question.getBoundingClientRect().height - (lastRow(question).bottom - words.getClientRects()[0].top);
        return {
          "the hero's typed line": below(".hero-field p", ".hero-caret") > -4,
          "the line typed in the app": below(".plate-typed", ".plate-caret") > -4,
          "the question": spare > parseFloat(getComputedStyle(question).lineHeight) / 2,
        };
      });
      for (const [line, isAlone] of Object.entries(carets)) if (isAlone) alone.push(`${line} at ${width}px`);
    }
    expect(alone, "carets on a line of their own").toEqual([]);
  });
});

test.describe("the top bar in the hand", () => {
  for (const width of [390, 320]) {
    test.describe(`${width} wide`, () => {
      test.use({ ...PHONE, viewport: { width, height: 760 } });

      test("the logo, each section's link and Download answer to a thumb", async ({ landing }) => {
        // A target may be drawn smaller than it can be pressed. What matters is
        // how far up and down from its middle a touch still lands on it.
        const reach = await landing.page.getByRole("banner").getByRole("link").evaluateAll((links) =>
          links.map((link) => {
            const box = link.getBoundingClientRect();
            const x = box.left + box.width / 2;
            const middle = box.top + box.height / 2;
            const lands = (y: number) => document.elementFromPoint(x, y)?.closest("a") === link;
            let up = 0;
            let down = 0;
            while (up < 60 && lands(middle - up - 1)) up++;
            while (down < 60 && lands(middle + down)) down++;
            return { name: link.getAttribute("aria-label") ?? link.textContent!.trim(), tall: up + down };
          }),
        );
        expect(reach.map((link) => link.name)).toEqual(["Shruty home", "Vani", "Kosha", "Smriti", "Download"]);
        // 44px is the size a thumb is taken to need.
        for (const link of reach) expect.soft(link.tall, `${link.name}: pixels tall where a touch lands`).toBeGreaterThanOrEqual(44);
      });
    });
  }
});

test.describe("after a tap", () => {
  test.use({ ...PHONE, viewport: UPRIGHT });

  test("nothing is styled for a pointer resting on it, because a phone has none", async ({ landing }) => {
    // On a touch screen "hover" begins with a tap and never ends, so a button
    // would stay lifted. Every hover style must be kept to devices that hover.
    expect(await landing.page.evaluate(() => matchMedia("(hover: none)").matches), "this is a touch screen").toBe(true);
    const loose = await landing.page.evaluate(() => {
      const found: string[] = [];
      const walk = (rules: CSSRuleList, guarded: boolean) => {
        for (const rule of rules) {
          if (rule instanceof CSSMediaRule) walk(rule.cssRules, guarded || /hover:\s*hover/.test(rule.conditionText));
          else if (rule instanceof CSSStyleRule && rule.selectorText.includes(":hover") && !guarded) found.push(rule.selectorText);
          else if ("cssRules" in rule) walk((rule as CSSGroupingRule).cssRules, guarded);
        }
      };
      for (const sheet of document.styleSheets) walk(sheet.cssRules, false);
      return found;
    });
    expect(loose, "hover styles that a touch screen would also get").toEqual([]);

    const download = landing.page.getByRole("banner").getByRole("link", { name: "Download" });
    const resting = await download.evaluate((button) => getComputedStyle(button).backgroundColor);
    const arrived = landing.untilScrolled();
    await download.tap();
    await arrived;
    await expect(download).toHaveCSS("transform", "none");
    await expect(download).toHaveCSS("background-color", resting);
  });
});

test.describe("small print on a phone", () => {
  // What counts as a sentence: four words or more, not set in capitals.
  const sizes = () => {
    const ownWords = (el: Element) =>
      [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent!.trim()).join(" ").trim();
    const found: { words: string; size: number; sentence: boolean }[] = [];
    for (const el of document.querySelectorAll("body *")) {
      const words = ownWords(el);
      const style = getComputedStyle(el);
      if (!words || !el.getClientRects().length || style.visibility === "hidden") continue;
      found.push({
        words: words.slice(0, 40),
        size: parseFloat(style.fontSize),
        sentence: style.textTransform !== "uppercase" && words.split(/\s+/).length >= 4,
      });
    }
    return found;
  };

  test.describe("on a common phone", () => {
    test.use({ ...PHONE, viewport: UPRIGHT });

    test("nothing is under 10px, and no sentence under 12px", async ({ landing }) => {
      const all = await landing.page.evaluate(sizes);
      expect(all.length).toBeGreaterThan(100);
      expect(all.filter((text) => text.size < 10), "text under 10px").toEqual([]);
      expect(all.filter((text) => text.sentence && text.size < 12), "sentences under 12px").toEqual([]);
    });
  });

  test.describe("on the smallest phone", () => {
    test.use({ ...PHONE, viewport: { width: 320, height: 568 } });

    test("nothing is under 9px, and no sentence under 12px", async ({ landing }) => {
      // Two rows have no room for 10px here: the top bar's words and a plate's label.
      const all = await landing.page.evaluate(sizes);
      expect(all.filter((text) => text.size < 9), "text under 9px").toEqual([]);
      expect(all.filter((text) => text.sentence && text.size < 12), "sentences under 12px").toEqual([]);
    });
  });
});

test.describe("a phone held sideways", () => {
  for (const size of [{ width: 844, height: 390 }, { width: 667, height: 375 }]) {
    test.describe(`${size.width} by ${size.height}`, () => {
      test.use({ ...PHONE, viewport: size });

      test("the whole headline is on the first screen", async ({ landing }) => {
        const headline = (await landing.page.getByRole("heading", { level: 1 }).boundingBox())!;
        expect(headline.y + headline.height, "foot of the headline").toBeLessThanOrEqual(size.height);
        // And it is still set at a headline's size: 44px or more.
        await expect(landing.page.getByRole("heading", { level: 1 })).toHaveCSS("font-size", /^(4[4-9]|[5-9]\d)(\.\d+)?px$/);
      });
    });
  }
});
