/* Masthead nav: a hairline slides under the movement being read, and rests out
   of sight everywhere else on the page (hero, download, promise). */
(() => {
  const nav = document.querySelector('.masthead-nav');
  const mark = nav?.querySelector('.nav-mark');
  if (!nav || !mark) return;

  const links = [...nav.querySelectorAll('a[href^="#"]')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const linkFor = (hash) => links.find((l) => l.getAttribute('href') === hash);
  const current = () => links.find((l) => l.hasAttribute('aria-current'));

  function place(target) {
    if (!target) {
      mark.style.width = '0px';
      mark.classList.remove('is-ready');
      return;
    }
    mark.style.width = `${target.offsetWidth}px`;
    mark.style.transform = `translateX(${target.offsetLeft}px)`;
    mark.classList.add('is-ready');
  }

  // `target` may be undefined: then no movement is current and the mark hides.
  function activate(target) {
    for (const link of links) {
      if (link === target) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
    place(target);
  }

  links.forEach((link) => {
    link.addEventListener('pointerenter', () => place(link));
    link.addEventListener('pointerleave', () => place(current()));
    link.addEventListener('focus', () => place(link));
    link.addEventListener('blur', () => place(current()));
  });

  // A movement counts as being read while it crosses a thin band just above the
  // middle of the screen. The observer reports only changes, so this set keeps
  // the whole picture; from it the mark can also tell that no movement is there.
  const sections = ['#vani', '#kosha', '#smriti']
    .map((id) => document.querySelector(id))
    .filter(Boolean);
  const observing = sections.length > 0 && 'IntersectionObserver' in window;
  const inBand = new Set();
  let jumping = false;
  let settle;

  const sync = () => {
    const section = sections.find((s) => inBand.has(s));
    activate(section && linkFor(`#${section.id}`));
  };

  if (observing) {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) inBand.add(entry.target);
          else inBand.delete(entry.target);
        }
        if (!jumping) sync();
      },
      { rootMargin: '-45% 0px -50% 0px' }
    );
    sections.forEach((section) => observer.observe(section));
  }

  // An in-page link scrolls smoothly past everything on the way. Name the
  // destination at once and hold it until the page comes to rest, so the mark
  // goes straight there instead of calling at each movement it passes.
  const release = () => {
    jumping = false;
    window.removeEventListener('scroll', hold);
    if (observing) sync();
  };
  function hold() {
    clearTimeout(settle);
    settle = setTimeout(release, 160);
  }
  function jumpTo(hash) {
    activate(linkFor(hash));
    jumping = true;
    window.addEventListener('scroll', hold, { passive: true });
    clearTimeout(settle);
    settle = setTimeout(release, 400);
  }

  document.addEventListener('click', (event) => {
    const hash = event.target.closest?.('a[href^="#"]')?.getAttribute('href');
    if (hash && hash.length > 1) jumpTo(hash);
  });
  window.addEventListener('hashchange', () => jumpTo(location.hash));

  const refresh = () => place(current());

  refresh();
  if (document.fonts?.ready) document.fonts.ready.then(refresh);
  window.addEventListener('resize', refresh);

  if (!reduced.matches) {
    nav.addEventListener('pointerleave', () => place(current()));
  }
})();

/* Masthead: a solid cream sheet with a gold line while something dark is
   under it, frosted paper with a sage line over the page (site.css).

   The dark grounds are the painting, the download band and the footer. Two
   things are told apart, because the line and the sheet change at different
   moments:
   - .on-paper: nothing dark lies across the foot of the bar, where the wave
     is drawn. The line turns sage as soon as paper reaches it.
   - .is-frosted: nothing dark lies under any part of the bar. Only then may
     the sheet thin, or what is left of the dark shows through it as grey. */
(() => {
  const masthead = document.querySelector('.masthead');
  const dark = [...document.querySelectorAll('.hero, .closing, .colophon')];
  if (!masthead || !dark.length) return;

  let asked = false;
  function look() {
    asked = false;
    const foot = masthead.offsetHeight;
    const boxes = dark.map((ground) => ground.getBoundingClientRect());
    const atTheLine = boxes.some((box) => box.top < foot && box.bottom > foot);
    const underTheBar = boxes.some((box) => box.top < foot && box.bottom > 0);
    masthead.classList.toggle('on-paper', !atTheLine);
    masthead.classList.toggle('is-frosted', !underTheBar);
  }
  // Scrolling reports many times a frame; one look a frame is enough.
  function ask() {
    if (asked) return;
    asked = true;
    requestAnimationFrame(look);
  }

  look();
  window.addEventListener('scroll', ask, { passive: true });
  window.addEventListener('resize', ask);
})();

/* Download shelf: six builds as tiles. Pressing one names that build in the
   line beside the note. A build that is published carries its file and size,
   and that line becomes a link to it; a build with no file yet stays plain
   words. Each tile carries its build's details as data attributes, rendered
   from the one list in index.astro. */
(() => {
  const band = document.querySelector('#download');
  const tiles = band ? [...band.querySelectorAll('[data-pick]')] : [];
  if (!tiles.length) return;

  const go = band.querySelector('[data-go]');
  const goLink = band.querySelector('[data-go-link]');
  const goTitle = band.querySelector('[data-go-title]');
  const goMeta = band.querySelector('[data-go-meta]');
  const tileFor = (key) => tiles.find((tile) => tile.dataset.pick === key);
  // The Mac build's Terminal line, when the page has one: shown only while
  // macOS is chosen.
  const macInstall = band.querySelector('[data-mac-install]');

  // A published build is a link to its file; one that is not is words only, so
  // the line never looks like a button that does nothing.
  function show(tile) {
    const file = tile.dataset.file;
    if (file) {
      goLink.href = file;
      goLink.setAttribute('download', '');
      goTitle.textContent = `Download for ${tile.dataset.label}`;
      goMeta.textContent = `${tile.dataset.fmt} · ${tile.dataset.size}`;
      go.classList.add('has-file');
    } else {
      goLink.removeAttribute('href');
      goLink.removeAttribute('download');
      goTitle.textContent = `${tile.dataset.label} build`;
      goMeta.textContent = `${tile.dataset.fmt} · coming soon`;
      go.classList.remove('has-file');
    }
    if (macInstall) macInstall.hidden = tile.dataset.pick !== 'macos';
  }

  // Copy puts the line on the clipboard and says so for a moment. Where the
  // page may not use the clipboard, it selects the line to copy by hand.
  const copyButton = band.querySelector('[data-copy-command]');
  const command = band.querySelector('[data-install-command]');
  let copiedFor;
  copyButton?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(command.textContent.trim());
      copyButton.textContent = 'Copied';
      clearTimeout(copiedFor);
      copiedFor = setTimeout(() => (copyButton.textContent = 'Copy'), 2000);
    } catch {
      getSelection().selectAllChildren(command);
    }
  });

  function choose(tile) {
    for (const other of tiles) other.setAttribute('aria-pressed', String(other === tile));
    show(tile);
  }

  tiles.forEach((tile) => tile.addEventListener('click', () => choose(tile)));
  show(tiles.find((tile) => tile.getAttribute('aria-pressed') === 'true') || tiles[0]);

  // Claim only what the browser can actually tell us: the operating system,
  // never the chip (every Mac reports Intel), and nothing on a phone or tablet,
  // where there is no build to offer. Returns the build to preselect and the
  // name to show, or null to leave the page's default in place.
  function detectPlatform() {
    const ua = navigator.userAgent;
    const hint = navigator.userAgentData?.platform || navigator.platform || '';
    const touchMac = /Mac/i.test(hint) && navigator.maxTouchPoints > 1; // iPadOS
    if (touchMac || /Android|iPhone|iPad|iPod/i.test(ua)) return null;
    if (/Win/i.test(hint) || /Windows/i.test(ua)) return { key: 'windows' };
    if (/Mac/i.test(hint) || /Macintosh/i.test(ua)) return { key: 'macos' };
    if (/Linux/i.test(hint) || /Linux/i.test(ua)) {
      if (/Arch/i.test(ua)) return { key: 'arch' };
      if (/Ubuntu/i.test(ua)) return { key: 'ubuntu' };
      if (/Debian/i.test(ua)) return { key: 'debian' };
      if (/Fedora|Red Hat|CentOS|Rocky|Alma/i.test(ua)) return { key: 'rhel' };
      // Most browsers on Linux do not name the distribution.
      return { key: 'ubuntu', name: 'Linux' };
    }
    return null;
  }

  // Light the visitor's own build and say so on its tile. The tag reports the
  // detection and nothing else: pressing another tile does not move it. Where
  // only "Linux" is known, the guess is tagged as that, not as a certainty.
  const detected = detectPlatform();
  const own = detected && tileFor(detected.key);
  if (own) {
    choose(own);
    const tag = document.createElement('span');
    tag.className = 'shelf-tag';
    tag.textContent = detected.name || 'This machine';
    own.append(tag);
  }
})();

/* Closing CTA: unveil the material swatch once it scrolls into view. */
(() => {
  const swatch = document.querySelector('[data-reveal-swatch]');
  if (!swatch) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced || !('IntersectionObserver' in window)) {
    swatch.classList.add('is-in');
    return;
  }
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        swatch.classList.add('is-in');
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.3 }
  );
  observer.observe(swatch);
})();
