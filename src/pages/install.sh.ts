import type { APIRoute } from "astro";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { macBuild } from "../downloads";
import template from "../installer/install-mac.sh?raw";

/* /install.sh, the one-line installer for macOS: the shelf shows
   `curl -fsSL <site>/install.sh | bash` beside the DMG. It is written when the
   site is built, with the DMG's full address and checksum filled in, so the
   checksum always matches the file published with it. The full address needs
   SITE_URL; built without one, the script only says to download the DMG, and
   the page does not offer it (index.astro). */
export const GET: APIRoute = ({ site }) => {
  const dmg = readFileSync(join(process.cwd(), "public", macBuild.file));
  const sha256 = createHash("sha256").update(dmg).digest("hex");
  const script = template
    .replaceAll("__INSTALL_URL__", site ? new URL("/install.sh", site).href : "<site>/install.sh")
    .replaceAll("__DMG_URL__", site ? new URL(macBuild.file, site).href : "")
    .replaceAll("__DMG_SHA256__", sha256);
  return new Response(script, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
};
