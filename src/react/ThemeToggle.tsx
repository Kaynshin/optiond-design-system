'use client';

import {
  forwardRef,
  useEffect,
  useState,
  type ButtonHTMLAttributes,
  type MouseEvent,
} from 'react';

export type Theme = 'light' | 'dark';

export interface ThemeToggleProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  theme?: Theme;
  defaultTheme?: Theme;
  onThemeChange?: (theme: Theme) => void;
  storageKey?: string;
  lightLabel?: string;
  darkLabel?: string;
  toggleLabel?: string;
  showLabel?: boolean;
}

const THEME_SYNC_EVENT = 'od-theme-change';

function isTheme(value: string | null): value is Theme {
  return value === 'light' || value === 'dark';
}

function applyThemeToDocument(theme: Theme): void {
  if (typeof document === 'undefined') {
    return;
  }
  const root = document.documentElement;
  root.setAttribute('data-theme', theme);
  root.classList.toggle('dark', theme === 'dark');
}

function readStoredTheme(storageKey: string): Theme | null {
  if (typeof window === 'undefined') {
    return null;
  }
  try {
    const value = window.localStorage.getItem(storageKey);
    return isTheme(value) ? value : null;
  } catch {
    return null;
  }
}

function writeStoredTheme(storageKey: string, theme: Theme): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.localStorage.setItem(storageKey, theme);
  } catch {
    return;
  }
}

function readDocumentTheme(): Theme | null {
  if (typeof document === 'undefined') {
    return null;
  }
  const root = document.documentElement;
  const attr = root.getAttribute('data-theme');
  if (isTheme(attr)) {
    return attr;
  }
  if (root.classList.contains('dark')) {
    return 'dark';
  }
  return null;
}

export const ThemeToggle = forwardRef<HTMLButtonElement, ThemeToggleProps>(function ThemeToggle(
  {
    theme,
    defaultTheme = 'light',
    onThemeChange,
    storageKey = 'optiond-theme',
    lightLabel = 'Light',
    darkLabel = 'Dark',
    toggleLabel = 'Dark theme',
    showLabel = true,
    className,
    onClick,
    'aria-label': ariaLabel,
    ...rest
  },
  ref,
) {
  const isControlled = theme !== undefined;
  const [internalTheme, setInternalTheme] = useState<Theme>(defaultTheme);
  const currentTheme: Theme = isControlled ? theme : internalTheme;
  const isDark = currentTheme === 'dark';

  useEffect(() => {
    if (isControlled) {
      applyThemeToDocument(theme);
      return;
    }
    const resolved = readStoredTheme(storageKey) ?? readDocumentTheme() ?? defaultTheme;
    setInternalTheme(resolved);
    applyThemeToDocument(resolved);
  }, [isControlled, theme, defaultTheme, storageKey]);

  useEffect(() => {
    if (isControlled || typeof window === 'undefined') {
      return;
    }
    const handleSync = (event: Event) => {
      const detail = (event as CustomEvent<{ storageKey?: string; theme?: Theme }>).detail;
      if (detail && detail.storageKey === storageKey && detail.theme && isTheme(detail.theme)) {
        setInternalTheme(detail.theme);
      }
    };
    window.addEventListener(THEME_SYNC_EVENT, handleSync);
    return () => {
      window.removeEventListener(THEME_SYNC_EVENT, handleSync);
    };
  }, [isControlled, storageKey]);

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    onClick?.(event);
    if (event.defaultPrevented) {
      return;
    }
    const nextTheme: Theme = isDark ? 'light' : 'dark';
    if (!isControlled) {
      setInternalTheme(nextTheme);
      applyThemeToDocument(nextTheme);
      writeStoredTheme(storageKey, nextTheme);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent(THEME_SYNC_EVENT, {
            detail: { storageKey, theme: nextTheme },
          }),
        );
      }
    }
    onThemeChange?.(nextTheme);
  };

  const classes = ['od-theme-toggle', className].filter(Boolean).join(' ');

  return (
    <button
      ref={ref}
      type="button"
      className={classes}
      aria-pressed={isDark}
      aria-label={ariaLabel ?? toggleLabel}
      onClick={handleClick}
      {...rest}
    >
      <span className="od-theme-toggle-icon" aria-hidden="true">
        {isDark ? (
          <svg
            width="14"
            height="14"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          >
            <circle cx="8" cy="8" r="3" />
            <path d="M8 1.5V3.25M8 12.75V14.5M1.5 8H3.25M12.75 8H14.5M3.4 3.4L4.65 4.65M11.35 11.35L12.6 12.6M12.6 3.4L11.35 4.65M4.65 11.35L3.4 12.6" />
          </svg>
        ) : (
          <svg
            width="14"
            height="14"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          >
            <path d="M13.25 10.2A5.5 5.5 0 0 1 5.8 2.75a5.5 5.5 0 1 0 7.45 7.45Z" />
          </svg>
        )}
      </span>
      {showLabel ? (
        <span className="od-theme-toggle-label">{isDark ? darkLabel : lightLabel}</span>
      ) : null}
    </button>
  );
});

ThemeToggle.displayName = 'ThemeToggle';
