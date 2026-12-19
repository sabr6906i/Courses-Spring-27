/** Course-list filters and how they are written into the link. */
export type Sort = "code" | "name" | "mean" | "size" | "fail";
export type RestrictionMode = "" | "none" | "has" | "allow" | "allow_override" | "override" | "deny";
export type PrereqFilter = "" | "none" | "has";
export type ConsentFilter = "" | "none" | "req";
export type MinorFilter = "" | "minor" | "non-minor";

export type Filters = {
  q: string;
  depts: string[];
  level: string;
  type: string;
  minor: MinorFilter;
  cats: string[];
  list: string;
  codes: string;
  rmode: RestrictionMode;
  rBatch: string;
  rDept: string;
  rProg: string;
  prereq: PrereqFilter;
  consent: ConsentFilter;
  fams: string[];
  slot: string;
  fits: boolean;
  graded: boolean;
  can: boolean;
  prereg: boolean;
  sort: Sort;
};

export const NO_FILTERS: Filters = {
  q: "",
  depts: [],
  level: "",
  type: "",
  minor: "",
  cats: [],
  list: "",
  codes: "",
  rmode: "",
  rBatch: "",
  rDept: "",
  rProg: "",
  prereq: "",
  consent: "",
  fams: [],
  slot: "",
  fits: false,
  graded: false,
  can: false,
  prereg: false,
  sort: "code",
};

const SORTS: Sort[] = ["code", "name", "mean", "size", "fail"];
const RMODES: RestrictionMode[] = ["", "none", "has", "allow", "allow_override", "override", "deny"];
const PREREQS: PrereqFilter[] = ["", "none", "has"];
const CONSENTS: ConsentFilter[] = ["", "none", "req"];
const MINORS: MinorFilter[] = ["", "minor", "non-minor"];

const LEGACY_CAT: Record<string, string> = {
  "Advanced Course.": "advanced",
  "Interdisciplinary STEM Course.": "stem",
  "Interdisciplinary HASMED Course": "hasmed",
};

export function parseFilters(p: URLSearchParams): Filters {
  const sort = p.get("sort") as Sort;
  const rmode = (p.get("rmode") ?? "") as RestrictionMode;
  const prereq = (p.get("prereq") ?? "") as PrereqFilter;
  const consent = (p.get("consent") ?? "") as ConsentFilter;
  const minor = (p.get("minor") ?? "") as MinorFilter;
  const cats = [...new Set(p.getAll("cat").map((c) => LEGACY_CAT[c] ?? c).filter(Boolean))];
  return {
    q: p.get("q") ?? "",
    depts: p.getAll("dept"),
    level: p.get("level") ?? "",
    type: p.get("type") ?? "",
    minor: MINORS.includes(minor) ? minor : "",
    cats,
    list: p.get("list") ?? "",
    codes: p.get("codes") ?? "",
    rmode: RMODES.includes(rmode) ? rmode : "",
    rBatch: p.get("rb") ?? "",
    rDept: p.get("rd") ?? "",
    rProg: p.get("rp") ?? "",
    prereq: PREREQS.includes(prereq) ? prereq : "",
    consent: CONSENTS.includes(consent) ? consent : "",
    fams: p.getAll("fam"),
    slot: p.get("slot") ?? "",
    fits: p.get("fits") === "1",
    graded: p.get("graded") === "1",
    can: p.get("can") === "1",
    prereg: p.get("prereg") === "1",
    sort: SORTS.includes(sort) ? sort : "code",
  };
}

export function serializeFilters(f: Filters): URLSearchParams {
  const p = new URLSearchParams();
  if (f.q.trim()) p.set("q", f.q.trim());
  f.depts.forEach((d) => p.append("dept", d));
  if (f.level) p.set("level", f.level);
  if (f.type) p.set("type", f.type);
  if (f.minor) p.set("minor", f.minor);
  f.cats.forEach((c) => p.append("cat", c));
  if (f.list) p.set("list", f.list);
  if (f.list === "custom" && f.codes.trim()) p.set("codes", f.codes.trim());
  if (f.rmode) p.set("rmode", f.rmode);
  if (f.rBatch) p.set("rb", f.rBatch);
  if (f.rDept) p.set("rd", f.rDept);
  if (f.rProg) p.set("rp", f.rProg);
  if (f.prereq) p.set("prereq", f.prereq);
  if (f.consent) p.set("consent", f.consent);
  f.fams.forEach((x) => p.append("fam", x));
  if (f.slot) p.set("slot", f.slot);
  if (f.fits) p.set("fits", "1");
  if (f.graded) p.set("graded", "1");
  if (f.can) p.set("can", "1");
  if (f.prereg) p.set("prereg", "1");
  if (f.sort !== "code") p.set("sort", f.sort);
  return p;
}

export const anyFilter = (f: Filters) => serializeFilters({ ...f, sort: "code" }).toString() !== "";

/* ---------- Pre-registration tab */
export type PSort = "code" | "name" | "seats" | "mean";
export type PFilters = { group: string; q: string; depts: string[]; can: boolean; fits: boolean; listed: boolean; sort: PSort };
export const NO_PFILTERS: PFilters = { group: "", q: "", depts: [], can: false, fits: false, listed: false, sort: "code" };

export function parsePFilters(p: URLSearchParams): PFilters {
  const sort = p.get("sort") as PSort;
  return {
    group: p.get("g") ?? "",
    q: p.get("q") ?? "",
    depts: p.getAll("dept"),
    can: p.get("can") === "1",
    fits: p.get("fits") === "1",
    listed: p.get("short") === "1",
    sort: ["code", "name", "seats", "mean"].includes(sort) ? sort : "code",
  };
}

export function serializePFilters(f: PFilters): URLSearchParams {
  const p = new URLSearchParams();
  if (f.group) p.set("g", f.group);
  if (f.q.trim()) p.set("q", f.q.trim());
  f.depts.forEach((d) => p.append("dept", d));
  if (f.can) p.set("can", "1");
  if (f.fits) p.set("fits", "1");
  if (f.listed) p.set("short", "1");
  if (f.sort !== "code") p.set("sort", f.sort);
  return p;
}
