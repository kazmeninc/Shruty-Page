<div align="center">
  <img src="readme/lotus.png" width="76" alt="" />
  <h1>Shruty</h1>
  <p><strong>Speak, and it is already written.</strong></p>
  <p>
    A quiet desktop dictation companion. Hold one key, speak naturally,<br />
    and your words arrive as text in the app you are already using.
  </p>
  <p>
    <img alt="Version 0.1.0" src="https://img.shields.io/badge/version-0.1.0-2B3427?style=flat-square" />
    <img alt="macOS available" src="https://img.shields.io/badge/macOS-Apple%20silicon-2B3427?style=flat-square" />
    <img alt="Windows and Linux in development" src="https://img.shields.io/badge/Windows%20%26%20Linux-in%20development-8a6d27?style=flat-square" />
    <img alt="Tauri 2" src="https://img.shields.io/badge/Tauri-2-2B3427?style=flat-square" />
    <img alt="Rust" src="https://img.shields.io/badge/Rust-workspace-2B3427?style=flat-square" />
  </p>
</div>

![The Dictation view: hold Space, speak, and the text lands in the box](readme/big-dictate-2.jpg)

## A shortcut, then your own words

No window to switch to. No draft to move. Hold a key anywhere on your system,
speak in your own rhythm, release, and the sentence is typed at the cursor — in
the thread, the note, the document, the terminal, the issue tracker.

- **Push to talk.** One configurable key, global to the whole system.
- **In any app.** The text arrives where you were already typing.
- **In your register.** Per-app tone, so chat stays casual and mail stays formal.
- **In many languages.** Detected for you, with a multilingual model.

Press `Esc` while speaking and the take is thrown away. Nothing half-finished is
ever typed into your work.

## Three parts, one habit

The app is organised the way speech itself works: what you say, the words you
keep, and the conversations you want to remember.

| Movement | In the app | What it does |
| :-- | :-- | :-- |
| **Vani** · *voice* | Dictation | Hold, speak, release. The transcript is typed, polished, in the app you had open. |
| **Kosha** · *treasury* | Dictionary, Voice snippets, App styles | A vocabulary that remembers your names, phrases that unfold as you say them, a tone per app. |
| **Smriti** · *memory* | Meetings | Conversations recorded, transcribed on your machine, and kept in order. |

### A vocabulary that remembers you

Names, acronyms, the private language of a team — the words you should only have
to teach once. Words with a *write it as* spelling are corrected in every
transcript, exactly as saved. Fix a dictation in History and Shruty offers to
remember the difference; nothing is added until you say so.

![The Dictionary: the words you say, and how they should be written](readme/qa-13-dictionary.jpg)

Word lists come in as Shruty's own JSON export, or a CSV of one word — or one
*said,written* pair — per line, the same layout Wispr Flow imports, and leave
the same way.

### Your everyday shortcuts

Give a short phrase a whole closing. A trigger works alone or mid-sentence, and
capitals and punctuation in what you said do not matter.

![Voice snippets: spoken triggers and the phrases they expand to](readme/qa-14-snippets.jpg)

### Still you, a different tone

The same voice, written differently in each app. Give Slack a casual register and
Mail a warm professional one, with a line of instruction for either. Cleanup
follows that tone and your dictionary together — when you have connected a model.

![App styles: a tone and instructions for each app you dictate into](readme/qa-15-styles.jpg)

### Conversations, kept in order

Start the recorder and give the room your attention instead of your typing.
Afterwards: a timestamped transcript, corrected by your own dictionary, with a
speaker name for any line. Connect a model and the decisions are pulled clear,
the next steps listed, and you can ask what was said — with the lines it came
from cited.

![Smriti: a recorded meeting, its transcript, and a question across meetings](readme/qa-12-smriti-meeting.jpg)

## A trail of thoughts

Everything you have dictated is kept, searchable, and filterable by the app it
went into. Correct a line and the fix is offered to the dictionary; copy it,
or remove it, from the same row.

![History: every thought, by app, with edit, copy and remove on each row](readme/big-history.jpg)

## The quiet part

There is no account, no sign-up, and nothing sent anywhere you did not name.

- **Transcription** — local Whisper on your machine, or an endpoint you choose.
  The choice is visible, and it is yours.
- **Your keys** — kept in the system keychain, never in a plain file.
- **Your data** — a SQLite file on your disk. Your dictionary and snippets
  export to plain files whenever you like.
- **Your models** — downloaded from the whisper.cpp collection, written whole or
  not at all, checked before use.

Optional polish — cleanup, meeting summaries, questions — is a language model
you connect yourself. Dictation works on its own without one.

## A setup that suits you

Provider changes apply right away, with no restart. Pick a transcription
provider or a local model file, set your push-to-talk key, your language and your
microphone, and choose the app's own look.

![Settings: the transcription provider, the optional language model, and the way you speak](readme/big-settings.jpg)

## Install

**macOS, Apple silicon** · macOS 12 or newer · 11 MB

Download the DMG from the site's download shelf and move `Shruty.app` to
`/Applications`. The build is signed but not notarised, so the first launch of a
browser-downloaded copy needs right-click → Open.

Or use the one-line installer the download page prints, which fetches the DMG,
checks its SHA-256, installs it, and opens it:

```sh
curl -fsSL <site>/install.sh | bash
```

A file fetched with `curl` carries no quarantine flag, so macOS opens it without
the extra prompt. `SHRUTY_INSTALL_DIR` installs somewhere else, if you would
rather try it first.

**Windows and Linux** are in development. The same source builds for both; they
are simply less exercised than the Mac.

## Under the hood

A Tauri 2 shell around four Rust crates and a React frontend, kept in the Shruty
source repository beside this site. The dependency rule points inward and only
inward — `core` → `infrastructure` → `application` → `domain` — so the domain
knows nothing of files, networks or platforms.

Audio is captured with `cpal`, cut on voice activity, and transcribed either
locally or over HTTP. The hotkey is a system-wide key; the text is typed into
the focused app, with clipboard paste as the fallback. History, dictionary,
snippets and meetings live in SQLite, migrated in place. Settings are written to
`.env`, API keys to the OS keychain, and saving them rebuilds the service graph.

## This repository

The repository holds the one-page site for the app
([Astro](https://astro.build)), the `curl | bash` installer, and the published
DMG. `public/downloads/` is committed here: it is the file the site serves, and
`src/pages/install.sh.ts` reads it to write the checksum into the installer.

```sh
npm install        # Node 22.23.4 or newer
npm run dev        # http://localhost:4321
npm run build      # into dist/; set SITE_URL to publish absolute links
npm run test:e2e   # Playwright, against a served build
```

With `SITE_URL` set, the page carries a canonical link, `og:url`, and whole-address
`og:image`/`twitter:image`; without it, those lines are left out and the
installer line is not offered. `npm run share-picture` redraws `og-image.jpg` from
the live hero and the home-screen icons from the copy of the app's icon in
`src/assets/app-icon-512.png`.

The images in `readme/` are captures of the running application, not mockups.
Regenerate them from the app and replace the files when a view changes.
