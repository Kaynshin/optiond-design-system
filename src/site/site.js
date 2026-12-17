(() => {
  const STORAGE_KEY = 'od-theme';
  const SUN_ICON =
    '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="8" cy="8" r="3"></circle><path d="M8 1.5V3.25M8 12.75V14.5M1.5 8H3.25M12.75 8H14.5M3.4 3.4L4.65 4.65M11.35 11.35L12.6 12.6M12.6 3.4L11.35 4.65M4.65 11.35L3.4 12.6"></path></svg>';
  const MOON_ICON =
    '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M13.25 10.2A5.5 5.5 0 0 1 5.8 2.75a5.5 5.5 0 1 0 7.45 7.45Z"></path></svg>';

  const isTheme = (value) => value === 'light' || value === 'dark';

  const readStoredTheme = () => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      return isTheme(stored) ? stored : null;
    } catch {
      return null;
    }
  };

  const writeStoredTheme = (theme) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      return;
    }
  };

  const readSystemTheme = () => {
    if (typeof window.matchMedia === 'function' && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
    return 'light';
  };

  const syncToggleButtons = (theme) => {
    const isDark = theme === 'dark';
    const buttons = document.querySelectorAll('[data-site-theme-toggle]');
    for (const button of buttons) {
      const lightLabel = button.getAttribute('data-light-label') || 'Passer en thème clair';
      const darkLabel = button.getAttribute('data-dark-label') || 'Passer en thème sombre';
      button.setAttribute('aria-pressed', String(isDark));
      button.setAttribute('aria-label', isDark ? lightLabel : darkLabel);
      const labelNode = button.querySelector('.od-theme-toggle-label');
      if (labelNode) {
        labelNode.textContent = isDark ? 'Dark' : 'Light';
      }
      const iconNode = button.querySelector('.od-theme-toggle-icon');
      if (iconNode) {
        iconNode.innerHTML = isDark ? SUN_ICON : MOON_ICON;
      }
    }
  };

  const applyTheme = (theme) => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    root.classList.toggle('dark', theme === 'dark');
    syncToggleButtons(theme);
  };

  const fallbackCopy = (text) => {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    let copied = false;
    try {
      copied = document.execCommand('copy');
    } catch {
      copied = false;
    }
    document.body.removeChild(area);
    return copied;
  };

  const copyText = async (text) => {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {
        return fallbackCopy(text);
      }
    }
    return fallbackCopy(text);
  };

  const wireThemeToggles = () => {
    const buttons = document.querySelectorAll('[data-site-theme-toggle]');
    for (const button of buttons) {
      button.addEventListener('click', () => {
        const current = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
        const next = current === 'dark' ? 'light' : 'dark';
        writeStoredTheme(next);
        applyTheme(next);
      });
    }
  };

  const wireCopyButtons = () => {
    const timers = new WeakMap();
    const buttons = document.querySelectorAll('[data-copy]');
    for (const button of buttons) {
      button.addEventListener('click', async () => {
        const value = button.getAttribute('data-copy');
        if (!value) {
          return;
        }
        const ok = await copyText(value);
        if (!ok) {
          return;
        }
        if (!button.dataset.copyOriginal) {
          button.dataset.copyOriginal = button.textContent || 'Copier';
        }
        const activeTimer = timers.get(button);
        if (activeTimer) {
          window.clearTimeout(activeTimer);
        }
        button.textContent = button.getAttribute('data-copy-feedback') || 'Copié';
        button.dataset.copied = 'true';
        const timer = window.setTimeout(() => {
          button.textContent = button.dataset.copyOriginal || 'Copier';
          delete button.dataset.copied;
          timers.delete(button);
        }, 1600);
        timers.set(button, timer);
      });
    }
  };

  const init = () => {
    const initialTheme = readStoredTheme() || readSystemTheme();
    applyTheme(initialTheme);
    wireThemeToggles();
    wireCopyButtons();
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
