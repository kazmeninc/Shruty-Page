# Shruty landing page

The one-page website for Shruty, the desktop dictation app in `../Codebase`.
It is a static [Astro](https://astro.build) site: one page
(`src/pages/index.astro`), one layout (`src/layouts/BaseLayout.astro`), one
stylesheet (`src/styles/site.css`) and two small scripts (`public/scripts/`).
It asks no other site for anything: the Outfit typeface is served from
`public/fonts/`.

No build of the app is published yet, so the page offers no download. The
download section names the six builds and says "coming soon".

## Requirements

- Node 22.23.4 or newer (`engines` in `package.json`).
- Google Chrome, for the tests and the share picture. Both use the Chrome
  already on the machine and download no browser.

## Run, build, test

Run these from this folder.

| Command | What it does |
| :-- | :-- |
| `npm install` | Installs dependencies. |
| `npm run dev` | Dev server at `http://localhost:4321`. |
| `npm run build` | Builds the site into `dist/`. |
| `npm run preview` | Serves the built site locally. |
| `npm run test:e2e` | Builds the site, serves it on `127.0.0.1:4527` and runs the Playwright tests in `e2e/`. |
| `npm run share-picture` | Redraws the share picture and the home-screen icons (see below). |

The tests cover loading, navigation, the download section, layout at eleven
screen sizes, use on a phone, and what the page claims about the app. Results
and traces go to `e2e/.results/`, which git ignores.

Coding agents: see `AGENTS.md` for how to start the dev server.

## The site's address: `SITE_URL`

The address the site is published at is not written in this repository. Give
it when building:

```sh
SITE_URL=https://example.com npm run build
```

With `SITE_URL` set, the page carries a canonical link, `og:url`, and
`og:image` and `twitter:image` as whole addresses, which link previews need.
Without it, those lines are left out and the share picture is named by its
path (`/og-image.jpg`), which only some apps follow. The site is expected at
the root of the address. `astro.config.mjs` reads the variable from the
environment, not from a `.env` file.

## Where the art lives

- `public/textures/hero-169.webp` and `hero-mobile.webp`: the hero painting,
  wide and for phones. Their sources are `ShrutyHero169.png` and
  `ShrutyHeroMobile. .png` at the top of the repository.
- `src/assets/painted/`: cut-outs from the painting (lotus, lily pads,
  bubbles, the flourish), used as decoration. They are copies from
  `../shruty_landing_page_assets/`, which holds the full set and a list of it
  in `asset_manifest.csv`.
- `src/assets/shruty-mark.png`: the logo mark.
- `public/textures/01-fine-paper-grain.webp` and `2B3427-tile.webp`: the
  paper grain and the dark material of the download section and the footer.
- `public/icons/`: the operating-system marks on the download tiles.

## The share picture

`public/og-image.jpg` is the card other apps show beside a shared link. It is
not drawn separately: it is a photograph of the page's own hero at 1200 by
630. Redraw it whenever the hero changes:

```sh
npm run dev               # in one terminal
npm run share-picture     # in another
```

To photograph a copy of the site at another address, name it:
`npm run share-picture -- http://host/`.

The same command writes `apple-touch-icon.png`, `icon-192.png` and
`icon-512.png` into `public/`, cut from the app's own icon at
`../Codebase/crates/shruty-core/icons/ios/AppIcon-512@2x.png`.
