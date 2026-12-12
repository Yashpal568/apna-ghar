"use client";

import { useEffect, useId, useRef, useState } from "react";

export const THEME_OPTIONS = [
  { id: "light", label: "Light", swatch: "#F3F4F6" },
  { id: "midnight", label: "Midnight", swatch: "#0B1120" },
  { id: "graphite", label: "Graphite", swatch: "#202328" },
  { id: "forest", label: "Forest", swatch: "#0B1715" },
  { id: "amoled", label: "AMOLED Black", swatch: "#000000" },
  { id: "system", label: "System default", swatch: "linear-gradient(135deg,#F3F4F6 50%,#0B1120 50%)" },
] as const;

export type ThemePreference = (typeof THEME_OPTIONS)[number]["id"];
export const THEME_STORAGE_KEY = "apna-ghar-theme";
export const THEME_CHANGE_EVENT = "apna-ghar-theme-change";

export function resolveTheme(theme: ThemePreference): Exclude<ThemePreference, "system"> {
  if (theme !== "system") return theme;
  return typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "midnight"
    : "light";
}

export function isThemePreference(value: string | null): value is ThemePreference {
  return THEME_OPTIONS.some((item) => item.id === value);
}

export function applyThemePreference(next: ThemePreference) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(THEME_STORAGE_KEY, next);
  document.documentElement.dataset.theme = resolveTheme(next);
  window.dispatchEvent(new CustomEvent(THEME_CHANGE_EVENT, { detail: { theme: next } }));
}

export default function ThemePicker({ compact = false }: { compact?: boolean }) {
  const [theme, setTheme] = useState<ThemePreference>("system");
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useEffect(() => {
    const syncFromStorage = () => {
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
      const next: ThemePreference = isThemePreference(saved) ? saved : "system";
      setTheme(next);
      document.documentElement.dataset.theme = resolveTheme(next);
    };

    syncFromStorage();

    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onSystemChange = () => {
      const current = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (!isThemePreference(current) || current === "system") {
        document.documentElement.dataset.theme = resolveTheme("system");
      }
    };
    const onThemeEvent = (event: Event) => {
      const detailTheme = (event as CustomEvent<{ theme?: string }>)?.detail?.theme ?? null;
      if (isThemePreference(detailTheme)) {
        setTheme(detailTheme);
      } else {
        syncFromStorage();
      }
    };
    const onPointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };

    media.addEventListener("change", onSystemChange);
    window.addEventListener(THEME_CHANGE_EVENT, onThemeEvent);
    window.addEventListener("storage", syncFromStorage);
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      media.removeEventListener("change", onSystemChange);
      window.removeEventListener(THEME_CHANGE_EVENT, onThemeEvent);
      window.removeEventListener("storage", syncFromStorage);
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  function chooseTheme(next: ThemePreference) {
    setTheme(next);
    applyThemePreference(next);
    setOpen(false);
  }

  return (
    <div ref={rootRef} className={compact ? "theme-control theme-control-compact" : "theme-control"}>
      <button
        className="theme-trigger"
        type="button"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={compact ? "Choose appearance" : "Choose appearance theme"}
        onClick={() => setOpen((value) => !value)}
      >
        <span className="theme-trigger-icon" aria-hidden="true">◐</span>
        <span className="theme-trigger-label">Appearance</span>
        <span aria-hidden="true">⌄</span>
      </button>
      {open && (
        <div id={menuId} className="theme-menu" role="group" aria-label="Choose a theme">
          <p>Choose your look</p>
          {THEME_OPTIONS.map((item) => (
            <button
              type="button"
              key={item.id}
              className={`theme-option ${theme === item.id ? "is-selected" : ""}`}
              aria-pressed={theme === item.id}
              onClick={() => chooseTheme(item.id)}
            >
              <span className="theme-swatch" style={{ background: item.swatch }} aria-hidden="true" />
              <span>{item.label}</span>
              {theme === item.id && <span className="theme-check" aria-label="Selected">✓</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
