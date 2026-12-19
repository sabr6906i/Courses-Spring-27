"use client";
import { useCallback, useEffect, useState } from "react";

export type PrefGroup = "normal" | "cminds";
export type Preferences = Record<PrefGroup, string[]>;

export const PREF_GROUPS: { id: PrefGroup; label: string; short: string }[] = [
  { id: "normal", label: "Prefer for Normal Elective", short: "Normal" },
  { id: "cminds", label: "CMInDS Elective", short: "CMInDS" },
];

const KEY = "course-finder.preferences.v1";
const EMPTY: Preferences = { normal: [], cminds: [] };

function read(): Preferences {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (!v || typeof v !== "object" || Array.isArray(v)) return EMPTY;
    const cleanList = (xs: unknown) => (Array.isArray(xs) ? [...new Set(xs.filter((x): x is string => typeof x === "string"))] : []);
    return { normal: cleanList(v.normal), cminds: cleanList(v.cminds) };
  } catch {
    return EMPTY;
  }
}

export function usePreferences() {
  const [prefs, setPrefs] = useState<Preferences>(EMPTY);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setPrefs(read());
    setReady(true);
    const on = (e: StorageEvent) => e.key === KEY && setPrefs(read());
    window.addEventListener("storage", on);
    return () => window.removeEventListener("storage", on);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(prefs));
    } catch {
      /* storage unavailable: preferences live for this visit only */
    }
  }, [prefs, ready]);

  const has = useCallback((g: PrefGroup, code: string) => prefs[g].includes(code), [prefs]);
  const rank = useCallback((g: PrefGroup, code: string) => {
    const i = prefs[g].indexOf(code);
    return i >= 0 ? i + 1 : 0;
  }, [prefs]);

  const toggle = useCallback(
    (g: PrefGroup, code: string) =>
      setPrefs((p) => ({
        ...p,
        [g]: p[g].includes(code) ? p[g].filter((c) => c !== code) : [...p[g], code],
      })),
    [],
  );

  const move = useCallback(
    (g: PrefGroup, code: string, dir: -1 | 1) =>
      setPrefs((p) => {
        const xs = p[g].slice();
        const i = xs.indexOf(code);
        const j = i + dir;
        if (i < 0 || j < 0 || j >= xs.length) return p;
        [xs[i], xs[j]] = [xs[j], xs[i]];
        return { ...p, [g]: xs };
      }),
    [],
  );

  const clear = useCallback(
    (g?: PrefGroup) => setPrefs((p) => (g ? { ...p, [g]: [] } : EMPTY)),
    [],
  );

  const count = prefs.normal.length + prefs.cminds.length;
  return { prefs, has, rank, toggle, move, clear, count };
}
