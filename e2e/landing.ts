import { expect, test as base, type Locator, type Page } from "@playwright/test";

/* The landing page as a visitor meets it, and the fixture tests start from.

   Parts are found by what a visitor sees or a screen reader announces: a
   landmark's name, a link's words. The exceptions are ornaments, which have
   no name to go by and are read by the page's own class names: the hero's
   geometry (the typed line and the bubbles) in `heroGeometry`, and the fan of
   kept conversations in `coveredCardWords`. */

/** Whose computer is visiting. The page lights the build for the visitor's
    system, which it learns from the browser, so tests must say who they are. */
export type Visitor = "mac" | "windows" | "linux" | "iphone";

const VISITORS: Record<Visitor, { userAgent: string; platform: string }> = {
  mac: { userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36", platform: "macOS" },
  windows: { userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36", platform: "Windows" },
  linux: { userAgent: "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36", platform: "Linux" },
  iphone: { userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1", platform: "iPhone" },
};

/** The three movements, by the names the page gives them. */
export const MOVEMENTS = [
  { id: "vani", name: "Vani", gloss: "voice", heading: /A shortcut, then/ },
  { id: "kosha", name: "Kosha", gloss: "treasury", heading: /A vocabulary that/ },
  { id: "smriti", name: "Smriti", gloss: "memory", heading: /Conversations,/ },
] as const;

export class Landing {
  /** Every address the page asked for, and everything that went wrong. */
  readonly requests: string[] = [];
  readonly problems: string[] = [];

  constructor(readonly page: Page) {
    page.on("request", (r) => this.requests.push(r.url()));
    page.on("requestfailed", (r) => this.problems.push(`failed: ${r.url()}`));
    page.on("pageerror", (e) => this.problems.push(`error: ${e.message}`));
    page.on("console", (m) => m.type() === "error" && this.problems.push(`console: ${m.text()}`));
  }

  get nav(): Locator {
    return this.page.getByRole("navigation", { name: "Sections" });
  }
  get hero(): Locator {
    return this.page.getByRole("region", { name: /Say it/ });
  }
  /** A section, by its heading. */
  section(heading: string | RegExp): Locator {
    return this.page.getByRole("region", { name: heading });
  }
  get download(): Locator {
    return this.section(/The words are already/);
  }
  get shelf(): Locator {
    return this.page.getByRole("group", { name: "Choose a build" });
  }
  /** The tile for one build. */
  build(name: string | RegExp): Locator {
    return this.shelf.getByRole("button", { name });
  }
  get chosenBuild(): Locator {
    return this.shelf.getByRole("button", { pressed: true });
  }
  /** The line under the builds that names the chosen one: a link to its file
      when one is published, plain words when it is still in development. */
  get chosenBuildLine(): Locator {
    return this.download.locator("[data-go-link]");
  }

  /** Scrolls the whole page, so pictures that load late are asked for. */
  async readToTheEnd() {
    await this.page.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 600) {
        scrollTo(0, y);
        await new Promise((r) => requestAnimationFrame(r));
      }
    });
    await this.page.waitForLoadState("networkidle");
  }

  /** Resolves when the page next finishes scrolling. Ask for it before the
      tap that scrolls: the page scrolls smoothly, and a measurement taken
      on the way gives whatever the scroll had reached. */
  untilScrolled(): Promise<void> {
    return this.page.evaluate(
      () => new Promise<void>((done) => addEventListener("scrollend", () => done(), { once: true })),
    );
  }

  /** How far below the top bar's lower edge a part starts, in pixels. */
  belowBar(part: Locator): Promise<number> {
    return part.evaluate(
      (node) => node.getBoundingClientRect().top - document.querySelector("body > header")!.getBoundingClientRect().bottom,
    );
  }

  /** Contrast of some words against whatever is behind them, measured from
      the picture on screen rather than from the stylesheet. Most of this
      page's words sit on a painting, on glass or on a grain, where the
      stylesheet's colours say little. The commonest shade in the picture is
      taken as the ground and the 2% of it furthest from that as the ink.
      4.5 is the usual floor for small text. */
  async contrastOf(words: Locator): Promise<number> {
    const box = await words.evaluate(async (node) => {
      // Put the words in the middle of the screen, clear of the top bar, at
      // once (the page scrolls smoothly otherwise), and let that be painted.
      node.scrollIntoView({ block: "center", behavior: "instant" });
      // Sections fade and slide in as they are reached. Wait until nothing
      // above the words is part-way through either, or the picture is of a
      // fade. Full opacity alone is not the end of it: the slide ends a
      // moment later, and a part still sliding is drawn soft, which reads as
      // weaker ink. Motion that never ends (a blinking caret) is not waited for.
      const arriving = () => {
        for (let part: Element | null = node as Element; part; part = part.parentElement) {
          if (Number(getComputedStyle(part).opacity) < 0.999) return true;
          for (const motion of part.getAnimations()) {
            const ends = Number(motion.effect?.getComputedTiming().endTime);
            if (motion.playState === "running" && Number.isFinite(ends)) return true;
          }
        }
        return false;
      };
      const frame = () => new Promise((painted) => requestAnimationFrame(painted));
      // Two frames first, so a reveal that is going to start has started.
      await frame();
      await frame();
      for (const started = performance.now(); arriving() && performance.now() - started < 5000; ) await frame();
      await frame();
      await frame();
      const text = [...node.childNodes].find((n) => n.nodeType === 3 && n.textContent!.trim()) ?? node;
      const range = document.createRange();
      range.selectNodeContents(text);
      const row = range.getClientRects()[0];
      return { x: row.left - 1, y: row.top - 1, width: row.width + 2, height: row.height + 2 };
    });
    const picture = await this.page.screenshot({ clip: box });
    return this.page.evaluate(async (png) => {
      const bitmap = await createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob());
      const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
      const pen = canvas.getContext("2d")!;
      pen.drawImage(bitmap, 0, 0);
      const pixels = pen.getImageData(0, 0, bitmap.width, bitmap.height).data;
      const part = (v: number) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : Math.pow((v / 255 + 0.055) / 1.055, 2.4));
      const shades: number[] = [];
      for (let i = 0; i < pixels.length; i += 4) {
        shades.push(0.2126 * part(pixels[i]) + 0.7152 * part(pixels[i + 1]) + 0.0722 * part(pixels[i + 2]));
      }
      shades.sort((a, b) => a - b);
      const ground = shades[Math.floor(shades.length / 2)];
      const dark = shades[Math.floor(shades.length * 0.02)];
      const light = shades[Math.floor(shades.length * 0.98)];
      const ink = Math.abs(dark - ground) > Math.abs(light - ground) ? dark : light;
      return (Math.max(ink, ground) + 0.05) / (Math.min(ink, ground) + 0.05);
    }, picture.toString("base64"));
  }

  /** The size a picture file really is, whatever the page says of it. */
  sizeOfPicture(address: string): Promise<{ width: number; height: number }> {
    return this.page.evaluate(async (src) => {
      const picture = new Image();
      picture.src = src;
      await picture.decode();
      return { width: picture.naturalWidth, height: picture.naturalHeight };
    }, address);
  }

  /** Words on the kept conversations' cards that lie under another card or
      under the question. Each card is turned a little, so points are taken
      along its words' own slanted row, not across the upright box around it. */
  coveredCardWords(): Promise<string[]> {
    return this.page.evaluate(() => {
      const stack = document.querySelector<HTMLElement>(".kept-stack")!;
      stack.scrollIntoView({ block: "center", behavior: "instant" });
      const origin = stack.getBoundingClientRect();
      const covered: string[] = [];
      for (const card of stack.querySelectorAll<HTMLElement>(".kept-card")) {
        const turn = ((parseFloat(getComputedStyle(card).rotate) || 0) * Math.PI) / 180;
        const left = origin.left + card.offsetLeft;
        const top = origin.top + card.offsetTop;
        const middle = { x: left + card.offsetWidth / 2, y: top + card.offsetHeight / 2 };
        for (const words of card.querySelectorAll<HTMLElement>("span")) {
          let under = 0;
          for (let across = 0.03; across < 1; across += 0.07) {
            for (const down of [0.25, 0.5, 0.75]) {
              // The point on the card as laid flat, then turned about the card's middle.
              const x = left + card.clientLeft + words.offsetLeft + words.offsetWidth * across - middle.x;
              const y = top + card.clientTop + words.offsetTop + words.offsetHeight * down - middle.y;
              const onTop = document.elementFromPoint(
                middle.x + x * Math.cos(turn) - y * Math.sin(turn),
                middle.y + x * Math.sin(turn) + y * Math.cos(turn),
              );
              if (onTop !== words && onTop !== card) under++;
            }
          }
          if (under) covered.push(`“${words.textContent!.trim()}” at ${under} points`);
        }
      }
      return covered;
    });
  }

  /** Where the hero's parts are on the page, in pixels. */
  heroGeometry() {
    return this.page.evaluate(() => {
      const box = (selector: string) => {
        const r = document.querySelector(selector)!.getBoundingClientRect();
        return { left: r.left, right: r.right, top: r.top + scrollY, bottom: r.bottom + scrollY };
      };
      return {
        field: box(".hero-field"),
        topRow: box(".hero-rule"),
        words: box(".hero-grid"),
        strip: box(".stat-strip"),
        masthead: box(".masthead"),
        bubbles: [...document.querySelectorAll(".hero-bub")].map((b) => {
          const r = b.getBoundingClientRect();
          return { x: r.left + r.width / 2, y: r.top + scrollY + r.height / 2 };
        }),
        sidewaysOverflow: document.documentElement.scrollWidth - innerWidth,
      };
    });
  }
}

export const test = base.extend<{ visitor: Visitor; landing: Landing }>({
  visitor: ["mac", { option: true }],
  // The visitor's browser name; the system hint is set in the page below.
  userAgent: async ({ visitor }, use) => use(VISITORS[visitor].userAgent),
  landing: async ({ page, visitor }, use) => {
    // Chrome reports the real machine's system whatever the browser name says,
    // so the hint the page reads is set to match the visitor.
    await page.addInitScript((platform) => {
      Object.defineProperty(navigator, "userAgentData", { get: () => ({ platform }) });
      Object.defineProperty(navigator, "platform", { get: () => platform });
    }, VISITORS[visitor].platform);
    const landing = new Landing(page);
    await page.goto("/");
    await use(landing);
  },
});

export { expect };
