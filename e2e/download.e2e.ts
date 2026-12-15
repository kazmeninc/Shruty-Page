import { expect, test } from "./landing";

/* Journey 3: the download band. Six builds, the visitor's own picked out, and
   an honest "not released yet". */

test.describe("download", () => {
  test("six builds are offered and none can be downloaded yet", async ({ landing }) => {
    await expect(landing.shelf.getByRole("button")).toHaveCount(6);
    await expect(landing.download).toContainText("Not released yet.");
    // Nothing in the band leads anywhere: there is no file to fetch.
    await expect(landing.download.getByRole("link")).toHaveCount(0);
    await expect(landing.download).toContainText("coming soon");
  });

  test("the line naming the chosen build is words, not something to press", async ({ landing }) => {
    // With nothing to download it must not pass for a button: the only
    // controls in the band are the six builds, and the line has no outline.
    await expect(landing.download.getByRole("button")).toHaveCount(6);
    await expect(landing.download.locator("[aria-disabled]")).toHaveCount(0);
    await expect(landing.chosenBuildLine).toHaveText(/build\s*dmg · coming soon$/);
    await expect(landing.chosenBuildLine).toHaveCSS("border-top-width", "0px");
    await expect(landing.chosenBuildLine).toHaveCSS("cursor", "auto");
  });

  test("picking a build names it, and only one is picked at a time", async ({ landing }) => {
    await landing.build(/Windows/).click();
    await expect(landing.chosenBuild).toHaveCount(1);
    await expect(landing.chosenBuild).toContainText("Windows");
    await expect(landing.download).toContainText("Windows build");
    await expect(landing.download).toContainText("exe · coming soon");

    await landing.build(/Arch Linux/).click();
    await expect(landing.chosenBuild).toHaveCount(1);
    await expect(landing.download).toContainText("Arch Linux build");
    await expect(landing.download).toContainText("AppImage · coming soon");
  });

  test.describe("for a visitor on a Mac", () => {
    test.use({ visitor: "mac" });
    test("the macOS build is picked and marked as theirs", async ({ landing }) => {
      await expect(landing.chosenBuild).toContainText("macOS");
      await expect(landing.chosenBuild).toContainText("This machine");
    });
  });

  test.describe("for a visitor on Windows", () => {
    test.use({ visitor: "windows" });
    test("the Windows build is picked and marked as theirs", async ({ landing }) => {
      await expect(landing.chosenBuild).toContainText("Windows");
      await expect(landing.chosenBuild).toContainText("This machine");
      await expect(landing.download).toContainText("Windows build");
    });
  });

  test.describe("for a visitor on Linux of an unnamed kind", () => {
    test.use({ visitor: "linux" });
    test("Ubuntu is offered as a guess and marked only as Linux", async ({ landing }) => {
      await expect(landing.chosenBuild).toContainText("Ubuntu");
      await expect(landing.chosenBuild).toContainText("Linux");
      await expect(landing.chosenBuild).not.toContainText("This machine");
    });
  });

  test.describe("for a visitor on a phone", () => {
    test.use({ visitor: "iphone", viewport: { width: 390, height: 844 } });
    test("no build is claimed as theirs", async ({ landing }) => {
      await expect(landing.shelf).not.toContainText("This machine");
      await expect(landing.chosenBuild).toHaveCount(1); // the page's default stays
    });
  });
});
