import { expect, test } from "./landing";

/* Journey 3: the download band. Six builds, the visitor's own picked out, the
   macOS build offered as a file, and an honest "coming soon" for the rest. */

const MAC_FILE = /\/downloads\/Shruty_0\.1\.0_arm64\.dmg$/;

test.describe("download", () => {
  test("six builds are offered, and only the macOS one can be downloaded", async ({ landing }) => {
    await expect(landing.shelf.getByRole("button")).toHaveCount(6);
    // The mac build is the page's default, so the line beside the note is a
    // link to its file; it is the only link in the band.
    await expect(landing.download.getByRole("link")).toHaveCount(1);
    await expect(landing.chosenBuildLine).toHaveAttribute("href", MAC_FILE);
    await expect(landing.chosenBuildLine).toHaveAttribute("download", "");
    await expect(landing.download).toContainText("not notarised");
  });

  test("the published file is served by this build", async ({ landing, baseURL }) => {
    const href = (await landing.chosenBuildLine.getAttribute("href"))!;
    const file = await landing.page.request.head(new URL(href, baseURL!).href);
    expect(file.status()).toBe(200);
    expect(file.headers()["content-type"]).toMatch(/application\/(x-apple-diskimage|octet-stream)/);
  });

  test("a build still in development is words, not something to press", async ({ landing }) => {
    await landing.build(/Windows/).click();
    // Choosing a build with no file drops the link: the line is plain words.
    await expect(landing.download.getByRole("link")).toHaveCount(0);
    await expect(landing.download.getByRole("button")).toHaveCount(6);
    await expect(landing.chosenBuildLine).not.toHaveAttribute("href");
    await expect(landing.download).toContainText("Windows build");
    await expect(landing.download).toContainText("exe · coming soon");
  });

  test("picking a build names it, and only one is picked at a time", async ({ landing }) => {
    await landing.build(/Windows/).click();
    await expect(landing.chosenBuild).toHaveCount(1);
    await expect(landing.chosenBuild).toContainText("Windows");
    await expect(landing.download).toContainText("Windows build");

    await landing.build(/Arch Linux/).click();
    await expect(landing.chosenBuild).toHaveCount(1);
    await expect(landing.download).toContainText("Arch Linux build");
    await expect(landing.download).toContainText("AppImage · coming soon");

    // Back to the mac build: the link returns.
    await landing.build(/^macOS/).click();
    await expect(landing.chosenBuildLine).toHaveAttribute("href", MAC_FILE);
  });

  test.describe("for a visitor on a Mac", () => {
    test.use({ visitor: "mac" });
    test("the macOS build is picked, marked as theirs, and ready to download", async ({ landing }) => {
      await expect(landing.chosenBuild).toContainText("macOS");
      await expect(landing.chosenBuild).toContainText("This machine");
      await expect(landing.chosenBuildLine).toHaveAttribute("href", MAC_FILE);
    });
  });

  test.describe("for a visitor on Windows", () => {
    test.use({ visitor: "windows" });
    test("the Windows build is picked, and named as coming soon", async ({ landing }) => {
      await expect(landing.chosenBuild).toContainText("Windows");
      await expect(landing.chosenBuild).toContainText("This machine");
      await expect(landing.download).toContainText("Windows build");
      await expect(landing.download.getByRole("link")).toHaveCount(0);
    });
  });

  test.describe("for a visitor on Linux of an unnamed kind", () => {
    test.use({ visitor: "linux" });
    test("Ubuntu is offered as a guess and marked only as Linux", async ({ landing }) => {
      await expect(landing.chosenBuild).toContainText("Ubuntu");
      await expect(landing.chosenBuild).toContainText("Linux");
      await expect(landing.chosenBuild).not.toContainText("This machine");
      await expect(landing.download.getByRole("link")).toHaveCount(0);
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
