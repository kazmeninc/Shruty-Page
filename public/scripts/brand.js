/* Shared page plumbing for the landing page: icons, theme, and scroll reveals.
   Loaded before site.js, which reads `window.shruty`. */
(() => {
  'use strict';

  const paths = {
    arrow: '<path d="M4 12h16m-6-6 6 6-6 6"/>',
    chevron: '<path d="m8 10 4 4 4-4"/>',
    copy: '<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',
    download: '<path d="M12 3v12m-5-5 5 5 5-5M4 15v6h16v-6" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
    moon: '<path d="M20.8 13.1A9 9 0 0 1 10.9 3.2a9 9 0 1 0 9.9 9.9Z"/>',
  };

  const S = (window.shruty = {
    icon(name, cls = '') {
      return `<svg class="icon ${cls}" aria-hidden="true" viewBox="0 0 24 24">${paths[name] || ''}</svg>`;
    },
    read(key, fallback) {
      try {
        return JSON.parse(localStorage.getItem(key)) ?? fallback;
      } catch {
        return fallback;
      }
    },
    save(key, value) {
      try {
        localStorage.setItem(key, JSON.stringify(value));
      } catch {
        /* Preferences are best-effort. */
      }
    },
    theme(value) {
      document.documentElement.dataset.theme = value;
      this.save('shruty-theme', value);
      document.querySelectorAll('[data-theme-toggle]').forEach((button) => {
        button.innerHTML = this.icon(value === 'dark' ? 'sun' : 'moon');
        button.setAttribute('aria-label', value === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
      });
    },
  });

  document.documentElement.classList.add('has-js');
  document.querySelectorAll('[data-icon]').forEach((el) => {
    el.outerHTML = S.icon(el.dataset.icon);
  });

  // The page ships light-only for now: `data-theme-lock` on <html> pins it.
  // Drop the lock and add a `[data-theme-toggle]` button to bring dark back.
  if (document.documentElement.dataset.themeLock === 'light') {
    document.documentElement.dataset.theme = 'light';
  } else {
    S.theme(S.read('shruty-theme', 'dark'));
    document.querySelectorAll('[data-theme-toggle]').forEach((button) => {
      button.addEventListener('click', () => {
        S.theme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
      });
    });
  }

  // Content marked .scroll-reveal starts hidden (see .has-js in site.css), so a
  // browser without the observer must be told to show it straight away.
  const reveals = document.querySelectorAll('.scroll-reveal');
  if (!('IntersectionObserver' in window)) {
    reveals.forEach((el) => el.classList.add('visible'));
    return;
  }
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.1 }
  );
  reveals.forEach((el) => observer.observe(el));
})();
