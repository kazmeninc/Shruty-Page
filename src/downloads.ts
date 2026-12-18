/** The published macOS build. The download shelf offers it (index.astro), and
    the Terminal installer fetches it (pages/install.sh.ts), so the two cannot
    point at different files. The file lives in public/. */
export const macBuild = {
  file: "/downloads/Shruty_0.1.0_arm64.dmg",
  size: "11 MB",
};
