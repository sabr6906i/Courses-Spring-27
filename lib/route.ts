"use client";
import { useEffect, useMemo, useRef, useState } from "react";

/**
 * Hash routes. Filters live in the query part (#/courses?dept=…&fam=L) so a filtered list
 * can be shared. Nothing about the student (their details, plan or shortlist) ever goes here.
 */
export type Route =
  | { tab: "courses"; code?: string; query?: string; slot?: string }
  | { tab: "professors"; prof?: string }
  | { tab: "planner" }
  | { tab: "prereg"; query?: string };

export function parseHash(hash: string): Route {
  const [path, query = ""] = hash.replace(/^#\/?/, "").split("?");
  const parts = path.split("/").map(decodeURIComponent);
  if (parts[0] === "professors") return { tab: "professors", prof: parts[1] || undefined };
  if (parts[0] === "planner") return { tab: "planner" };
  if (parts[0] === "prereg") return { tab: "prereg", query };
  return { tab: "courses", code: parts[1] || undefined, query };
}

export function href(r: Route) {
  if (r.tab === "professors") return `#/professors${r.prof ? "/" + encodeURIComponent(r.prof) : ""}`;
  if (r.tab === "planner") return "#/planner";
  if (r.tab === "prereg") return `#/prereg${r.query ? "?" + r.query : ""}`;
  const q = new URLSearchParams(r.query ?? "");
  if (r.slot) q.set("slot", r.slot);
  const qs = q.toString();
  return `#/courses${r.code ? "/" + encodeURIComponent(r.code) : ""}${qs ? "?" + qs : ""}`;
}

export function go(r: Route) {
  window.location.hash = href(r);
}

export function useRoute() {
  const [route, setRoute] = useState<Route>({ tab: "courses" });
  const [hash, setHash] = useState("");
  useEffect(() => {
    const on = () => {
      setHash(window.location.hash);
      setRoute(parseHash(window.location.hash));
    };
    on();
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  return { route, hash };
}

function readSaved(key: string): string {
  try {
    return localStorage.getItem(key) ?? "";
  } catch {
    return "";
  }
}

function writeSaved(key: string, value: string) {
  try {
    if (value) localStorage.setItem(key, value);
    else localStorage.removeItem(key);
  } catch {
    /* storage unavailable: filters live for this visit only */
  }
}

/**
 * Component state mirrored into the hash query (and optionally persisted in localStorage).
 * Edits replace the current history entry (no back-button spam); a query arriving from
 * outside (a shared link, Back) is read in. When navigated to without a query string,
 * saved filters are restored from localStorage so filters survive refreshes and tab switches.
 */
export function useHashQuery<T>(
  query: string,
  parse: (q: URLSearchParams) => T,
  serialize: (v: T) => URLSearchParams,
  base: string,
  storageKey?: string,
) {
  const [state, setState] = useState<T>(() => parse(new URLSearchParams(query)));
  const [ready, setReady] = useState(false);
  const written = useRef(query);

  useEffect(() => {
    if (!query && storageKey) {
      const saved = readSaved(storageKey);
      if (saved) {
        written.current = saved;
        setState(parse(new URLSearchParams(saved)));
      }
    }
    setReady(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!storageKey) return;
    const onStorage = (e: StorageEvent) => {
      if (e.key !== storageKey) return;
      const saved = e.newValue ?? "";
      written.current = saved;
      setState(parse(new URLSearchParams(saved)));
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey]);

  useEffect(() => {
    if (query === written.current) return;
    if (!query && storageKey) {
      written.current = "";
      return;
    }
    written.current = query;
    setState(parse(new URLSearchParams(query)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  const qs = useMemo(() => serialize(state).toString(), [state, serialize]);

  useEffect(() => {
    if (!ready) return;
    if (storageKey) writeSaved(storageKey, qs);
    if (qs === written.current) return;
    written.current = qs;
    const [cur] = window.location.hash.split("?");
    const path = cur && cur !== "#" && cur !== "#/" ? cur : base;
    const next = `${window.location.pathname}${window.location.search}${path}${qs ? "?" + qs : ""}`;
    window.history.replaceState(window.history.state, "", next);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qs, ready, query]);

  return [state, setState, qs] as const;
}
