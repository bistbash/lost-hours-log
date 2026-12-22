import React, { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

const KEY = "thc-theme"; // Also read in index.html, so the page opens in the right colours.

/** Switches between day and night mode. The choice is kept in this browser. */
export default function ThemeButton() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains("thc-dark"));

  useEffect(() => { document.documentElement.classList.toggle("thc-dark", dark); }, [dark]);

  const toggle = () => {
    const next = !dark;
    setDark(next);
    try { localStorage.setItem(KEY, next ? "dark" : "light"); } catch { /* private mode: lasts until the page closes */ }
  };

  const label = dark ? "מעבר למצב יום" : "מעבר למצב לילה";
  return (
    <button type="button" className="thc-info-btn thc-theme-btn" onClick={toggle} aria-label={label} title={label}>
      {dark ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  );
}
