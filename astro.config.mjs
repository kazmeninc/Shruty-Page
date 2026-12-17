// @ts-check
import { defineConfig } from 'astro/config';

// The address the site is published at, taken from the SITE_URL environment
// variable when the site is built, for example
//   SITE_URL=https://example.com npm run build
// Link previews need it. With it, the page gives its own address and its
// share picture in full (see src/layouts/BaseLayout.astro); without it, the
// picture is named by its path only and some apps show a shared link with no
// picture. No address is written here: it has not been chosen. The site is
// expected at the root of that address.
const site = process.env.SITE_URL?.trim() || undefined;

// https://astro.build/config
export default defineConfig({
  site,
});
