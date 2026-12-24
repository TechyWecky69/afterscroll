import { Moon, Sun } from 'lucide-react';
import { useEffect, useLayoutEffect, useState, type ReactNode } from 'react';

const support = 'https://ko-fi.com/iliveoffcaffine';
const themeKey = 'afterscroll:theme';
const systemTheme = '(prefers-color-scheme: dark)';

function readTheme() {
  try {
    const saved = localStorage.getItem(themeKey);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // The toggle still works for this page when storage is unavailable.
  }
  return undefined;
}

export function SiteHeader({ children }: { children?: ReactNode }) {
  const [theme, setTheme] = useState(readTheme);
  const [systemDark, setSystemDark] = useState(() => matchMedia(systemTheme).matches);
  const dark = theme ? theme === 'dark' : systemDark;

  useLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = dark ? 'dark' : 'light';
    const color = getComputedStyle(root).getPropertyValue('--ground').trim();
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', color);
  }, [dark]);

  useEffect(() => {
    const media = matchMedia(systemTheme);
    const syncSystem = () => setSystemDark(media.matches);
    function syncTheme(event: StorageEvent) {
      if (event.key === themeKey || event.key === null) setTheme(readTheme());
    }
    media.addEventListener('change', syncSystem);
    window.addEventListener('storage', syncTheme);
    return () => {
      media.removeEventListener('change', syncSystem);
      window.removeEventListener('storage', syncTheme);
    };
  }, []);

  function toggleTheme() {
    const next = dark ? 'light' : 'dark';
    setTheme(next);
    try {
      localStorage.setItem(themeKey, next);
    } catch {
      // Keep the selected appearance for the current page.
    }
  }

  return (
    <header className="site-header">
      <a className="brand" href="./"><span className="brand-mark" aria-hidden="true" />Afterscroll</a>
      <div className="header-actions">
        {children}
        <button className="theme-toggle" type="button" aria-label="Dark mode" aria-pressed={dark} title={dark ? 'Switch to light mode' : 'Switch to dark mode'} onClick={toggleTheme}>
          {dark ? <Sun size={19} aria-hidden="true" /> : <Moon size={19} aria-hidden="true" />}
        </button>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <span>Afterscroll is an independent project and isn’t affiliated with Instagram.</span>
      <nav aria-label="Site information">
        <a className="text-button" href="./terms.html">Terms &amp; privacy</a>
        <a className="text-button support-link" href={support} target="_blank" rel="noopener noreferrer">Support on Ko-fi</a>
      </nav>
    </footer>
  );
}
