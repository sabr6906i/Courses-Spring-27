"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { LIST_AREAS, LIST_ROLES, courseListTags, matchesCourseList, normCourseCode } from "@/lib/courseList";
import type { Data } from "@/lib/data";
import { allInstructors, allSlots, courseLevel } from "@/lib/data";
import { NO_FILTERS, anyFilter, parseFilters, serializeFilters, type Filters, type MinorFilter, type Sort } from "@/lib/filters";
import { failRate, fmtMean, letterTotal, meanGrade, mergeCounts } from "@/lib/grades";
import type { usePlan } from "@/lib/plan";
import { PREF_GROUPS, type PrefGroup, type usePreferences } from "@/lib/preferences";
import { codesIn, courseVerdict, type useProfile, type Verdict } from "@/lib/profile";
import { useHashQuery } from "@/lib/route";
import { sectionsClash, slotFamily, slotLabel } from "@/lib/slots";
import type { Course } from "@/lib/types";
import { CourseDetail } from "./CourseDetail";
import { EligBadge } from "./Elig";
import { GradeStrip } from "./GradeStrip";
import { MultiPick } from "./MultiPick";
import { RestrictionFilter, matchesRestrictions } from "./RestrictionFilter";

type Plan = ReturnType<typeof usePlan>;
type Prefs = ReturnType<typeof usePreferences>;
type ProfileApi = ReturnType<typeof useProfile>;

const FAMILIES = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12", "X"];
const LABS = ["L1", "L2", "L3", "L4", "L5", "L6", "LX"];
const CAT_TAGS = [
  { id: "advanced", label: "Advanced", match: (c: Course) => c.category === "Advanced Course." },
  { id: "stem", label: "STEM", match: (c: Course) => c.category === "Interdisciplinary STEM Course." },
  { id: "hasmed", label: "HASMED", match: (c: Course) => c.category === "Interdisciplinary HASMED Course" },
  { id: "hss", label: "HSS", match: (c: Course) => c.dept === "Humanities and Social Sciences" || c.code.startsWith("HS ") },
] as const;

/** "L1" matches that lab slot exactly; "L" (older links) any lab; "2" any of 2A/2B/2C. */
const famMatch = (fam: string, slot: string) => (fam.length > 1 && fam[0] === "L" ? slot === fam : slotFamily(slot) === fam);

export function CoursesView({ data, plan, prefs, profile, code, query, onDetails }: { data: Data; plan: Plan; prefs: Prefs; profile: ProfileApi; code?: string; query: string; onDetails: () => void }) {
  const [f, setF, qs] = useHashQuery<Filters>(query, parseFilters, serializeFilters, "#/courses", "course-finder.filters.v1");
  const set = useCallback((patch: Partial<Filters>) => setF((x) => ({ ...x, ...patch })), [setF]);
  const [showPrefs, setShowPrefs] = useState(true);
  const [copiedPref, setCopiedPref] = useState<PrefGroup | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const link = useCallback((c?: string) => `#/courses${c ? "/" + encodeURIComponent(c) : ""}${qs ? "?" + qs : ""}`, [qs]);

  const copyPref = async (g: PrefGroup, label: string) => {
    const items = prefs.prefs[g];
    const text = `${label}\n${items.map((c, i) => `${i + 1}. ${c}  ${data.byCode.get(c)?.name ?? ""}`).join("\n")}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedPref(g);
      setTimeout(() => setCopiedPref((cur) => (cur === g ? null : cur)), 1800);
    } catch {
      window.prompt("Copy this:", text);
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement || e.target instanceof HTMLTextAreaElement;
      if (e.key === "/" && !typing) {
        e.preventDefault();
        searchRef.current?.focus();
      }
      if (e.key === "Escape" && code && !document.querySelector("dialog[open]")) window.location.hash = link();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [code, link]);

  const summary = useMemo(() => {
    const m = new Map<string, { counts: Record<string, number>; mean: number | null; size: number; fail: number | null }>();
    for (const c of data.courses) {
      const offs = (data.offeringsByCode.get(c.code) ?? []).filter((o) => !o.small);
      const counts = mergeCounts(offs.map((o) => o.counts));
      m.set(c.code, { counts, mean: meanGrade(counts), size: offs.length ? letterTotal(counts) / offs.length : 0, fail: failRate(counts) });
    }
    return m;
  }, [data]);

  const verdicts = useMemo(() => {
    const m = new Map<string, Verdict>();
    if (profile.has) for (const c of data.courses) m.set(c.code, courseVerdict(c.code, data, profile.profile));
    return m;
  }, [data, profile.has, profile.profile]);

  const planned = useMemo(
    () => plan.plan.map((p) => data.byCode.get(p.code)?.sections[p.section]).filter((s): s is NonNullable<typeof s> => !!s),
    [plan.plan, data],
  );

  const options = useMemo(() => {
    const levels = [...new Set(data.courses.map((c) => courseLevel(c.code)).filter((x): x is number => x != null))].sort((a, b) => a - b);
    const types = [...new Set(data.courses.map((c) => c.type).filter((x): x is string => !!x))].sort();
    const batches = [...new Set(data.courses.flatMap((c) => (c.restrictions ?? []).map((r) => r.batch)).filter((b) => b && b !== "ALL"))].sort();
    const deptCount = new Map<string, number>();
    for (const c of data.courses) deptCount.set(c.dept, (deptCount.get(c.dept) ?? 0) + 1);
    const empty = new Set<string>();
    const listCounts = new Map<string, number>();
    listCounts.set("all", data.courses.filter((c) => matchesCourseList(c.code, "all", empty)).length);
    for (const r of LIST_ROLES) listCounts.set(`role:${r}`, data.courses.filter((c) => matchesCourseList(c.code, `role:${r}`, empty)).length);
    for (const a of LIST_AREAS) listCounts.set(`area:${a}`, data.courses.filter((c) => matchesCourseList(c.code, `area:${a}`, empty)).length);
    const minorCodes = new Set(data.courses.filter((c) => (data.preregByCode.get(c.code) ?? []).some((e) => e.group.id === "minor")).map((c) => c.code));
    return { levels, types, batches, deptCount, listCounts, minorCodes };
  }, [data]);

  const customCodes = useMemo(() => {
    const setCodes = new Set<string>();
    if (f.list === "custom" && f.codes.trim()) {
      for (const c of codesIn(f.codes)) setCodes.add(normCourseCode(c));
    }
    return setCodes;
  }, [f.list, f.codes]);

  const list = useMemo(() => {
    const needle = f.q.trim().toLowerCase();
    const compact = needle.replace(/\s+/g, "");
    const out = data.courses.filter((c) => {
      if (f.depts.length && !f.depts.includes(c.dept)) return false;
      if (f.level && String(courseLevel(c.code)) !== f.level) return false;
      if (f.type && c.type !== f.type) return false;
      if (f.minor === "minor" && !options.minorCodes.has(c.code)) return false;
      if (f.minor === "non-minor" && options.minorCodes.has(c.code)) return false;
      if (f.cats.length && !f.cats.some((id) => CAT_TAGS.find((t) => t.id === id)?.match(c))) return false;
      if (f.list && !matchesCourseList(c.code, f.list, customCodes)) return false;
      if (!matchesRestrictions(c, f, profile.profile)) return false;
      const slots = allSlots(c);
      if (f.slot && !slots.includes(f.slot)) return false;
      if (f.fams.length && !slots.some((s) => f.fams.some((x) => famMatch(x, s)))) return false;
      if (f.graded && !data.offeringsByCode.has(c.code)) return false;
      if (f.prereg && !data.preregByCode.has(c.code)) return false;
      if (f.can && verdicts.get(c.code)?.status === "no") return false;
      if (f.fits && !plan.has(c.code) && !c.sections.some((s) => planned.every((p) => !sectionsClash(s, p)))) return false;
      if (needle) {
        const hay = `${c.code} ${c.code.replace(/\s+/g, "")} ${c.name} ${allInstructors(c).join(" ")}`.toLowerCase();
        if (!hay.includes(needle) && !hay.includes(compact)) return false;
      }
      return true;
    });
    const s = (c: Course) => summary.get(c.code)!;
    out.sort((a, b) => {
      if (f.sort === "name") return a.name.localeCompare(b.name);
      if (f.sort === "mean") return (s(b).mean ?? -1) - (s(a).mean ?? -1);
      if (f.sort === "size") return s(b).size - s(a).size;
      if (f.sort === "fail") return (s(a).fail ?? 2) - (s(b).fail ?? 2);
      return a.code.localeCompare(b.code, "en", { numeric: true });
    });
    return out;
  }, [data, f, customCodes, options.minorCodes, profile.profile, summary, planned, plan, verdicts]);

  const selected = code ? data.byCode.get(code) : undefined;
  const toggleFam = (x: string) => set({ fams: f.fams.includes(x) ? f.fams.filter((y) => y !== x) : [...f.fams, x] });
  const toggleCat = (x: string) => set({ cats: f.cats.includes(x) ? f.cats.filter((y) => y !== x) : [...f.cats, x] });

  return (
    <div className={`courses ${selected ? "courses--open" : ""}`}>
      <div className="courses__main">
        <div className="filters">
          <input
            ref={searchRef}
            className="search"
            type="search"
            placeholder="Search code, course or professor"
            value={f.q}
            onChange={(e) => set({ q: e.target.value })}
            aria-label="Search courses"
          />
          <div className="filters__row">
            <MultiPick label="Departments" allLabel="All departments" options={data.depts} value={f.depts} onChange={(depts) => set({ depts })} counts={options.deptCount} />
            <select value={f.level} onChange={(e) => set({ level: e.target.value })} aria-label="Level">
              <option value="">Any level</option>
              {options.levels.map((l) => (
                <option key={l} value={String(l)}>
                  {l}-level
                </option>
              ))}
            </select>
            <select value={f.type} onChange={(e) => set({ type: e.target.value })} aria-label="Course type">
              <option value="">Any type</option>
              {options.types.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
            {options.minorCodes.size > 0 && (
              <select value={f.minor} onChange={(e) => set({ minor: e.target.value as MinorFilter })} aria-label="Minor status">
                <option value="">Minor &amp; non-minor</option>
                <option value="minor">Minor only ({options.minorCodes.size})</option>
                <option value="non-minor">Non-minor only ({data.courses.length - options.minorCodes.size})</option>
              </select>
            )}
            <select value={f.list} onChange={(e) => set({ list: e.target.value })} aria-label="Course list">
              <option value="">All courses</option>
              <option value="all">My course list ({options.listCounts.get("all") ?? 0})</option>
              <optgroup label="By list role">
                {LIST_ROLES.map((r) => (
                  <option key={r} value={`role:${r}`}>
                    {r} ({options.listCounts.get(`role:${r}`) ?? 0})
                  </option>
                ))}
              </optgroup>
              <optgroup label="By list area">
                {LIST_AREAS.map((a) => (
                  <option key={a} value={`area:${a}`}>
                    {a} ({options.listCounts.get(`area:${a}`) ?? 0})
                  </option>
                ))}
              </optgroup>
              <option value="custom">Custom course codes…</option>
            </select>
            <RestrictionFilter
              value={f}
              onChange={set}
              batches={options.batches}
              depts={data.profileDepts}
              programs={data.programs}
              profile={profile.profile}
              hasProfile={profile.has}
            />
            <select value={f.sort} onChange={(e) => set({ sort: e.target.value as Sort })} aria-label="Sort">
              <option value="code">Sort by code</option>
              <option value="name">Sort by name</option>
              <option value="mean">Highest mean grade first</option>
              <option value="fail">Lowest fail rate first</option>
              <option value="size">Largest classes first</option>
            </select>
          </div>
          <div className="filters__row">
            <label className="check">
              <input type="checkbox" checked={f.can} onChange={(e) => set({ can: e.target.checked })} />
              Hide ones I can&apos;t take
            </label>
            <label className="check">
              <input type="checkbox" checked={f.fits} onChange={(e) => set({ fits: e.target.checked })} />
              Fits my plan
            </label>
            <label className="check">
              <input type="checkbox" checked={f.prereg} onChange={(e) => set({ prereg: e.target.checked })} />
              In pre-registration
            </label>
            <label className="check">
              <input type="checkbox" checked={f.graded} onChange={(e) => set({ graded: e.target.checked })} />
              Has grading history
            </label>
          </div>
          {f.list === "custom" && (
            <input
              className="search listcodes"
              type="text"
              placeholder="Paste course codes (e.g. DS 602, CS 791, EE 782)"
              value={f.codes}
              onChange={(e) => set({ codes: e.target.value })}
              aria-label="Custom course codes"
            />
          )}
          <div className="slots" role="group" aria-label="Category and tag">
            <span className="slots__label">Category</span>
            {CAT_TAGS.map((t) => (
              <button key={t.id} type="button" className="chip" aria-pressed={f.cats.includes(t.id)} onClick={() => toggleCat(t.id)}>
                {t.label}
              </button>
            ))}
          </div>
          <div className="slots" role="group" aria-label="Slot">
            <span className="slots__label">Slot</span>
            {FAMILIES.map((x) => (
              <button key={x} type="button" className="chip" aria-pressed={f.fams.includes(x)} onClick={() => toggleFam(x)}>
                {x}
              </button>
            ))}
            <span className="slots__label slots__label--gap">Lab</span>
            {LABS.map((x) => (
              <button key={x} type="button" className="chip" aria-pressed={f.fams.includes(x) || f.fams.includes("L")} onClick={() => toggleFam(x)}>
                {x}
              </button>
            ))}
            {f.slot && (
              <button type="button" className="chip chip--on" onClick={() => set({ slot: "" })}>
                Only {f.slot} ✕
              </button>
            )}
          </div>
        </div>

        <section className="prefs" aria-label="Elective preferences">
          <div className="prefs__head">
            <h3>
              Elective preferences <small className="muted">{prefs.count || ""}</small>
            </h3>
            <button type="button" className="link" onClick={() => setShowPrefs((x) => !x)} aria-expanded={showPrefs}>
              {showPrefs ? "Hide" : "Show"}
            </button>
          </div>
          {showPrefs && (
            <div className="prefs__grid">
              {PREF_GROUPS.map((g) => {
                const items = prefs.prefs[g.id];
                return (
                  <div key={g.id} className="prefs__box">
                    <div className="prefs__top">
                      <h4>
                        {g.label} <small className="muted">({items.length})</small>
                      </h4>
                      {items.length > 0 && (
                        <span className="prefs__acts">
                          <button type="button" className="link" onClick={() => copyPref(g.id, g.label)}>
                            {copiedPref === g.id ? "Copied" : "Copy"}
                          </button>
                          <button type="button" className="link" onClick={() => prefs.clear(g.id)}>
                            Clear
                          </button>
                        </span>
                      )}
                    </div>
                    {items.length === 0 ? (
                      <p className="muted prefs__empty">Use the &ldquo;{g.short}&rdquo; button on any course below to add it here and set your preference order.</p>
                    ) : (
                      <ol className="short__list">
                        {items.map((cCode, n) => {
                          const course = data.byCode.get(cCode);
                          return (
                            <li key={cCode}>
                              <span className="short__n">{n + 1}</span>
                              <span className="short__body">
                                <a href={link(cCode)}>
                                  <b>{cCode}</b> {course?.name ?? ""}
                                </a>
                                {course && (
                                  <small className="muted">
                                    {[slotLabel(allSlots(course)), course.credits ? `${course.credits} cr` : ""].filter(Boolean).join(" · ")}
                                  </small>
                                )}
                              </span>
                              <span className="plan__ctl plan__ctl--row">
                                <button type="button" onClick={() => prefs.move(g.id, cCode, -1)} disabled={n === 0} aria-label={`Move ${cCode} up in ${g.label}`}>
                                  ↑
                                </button>
                                <button type="button" onClick={() => prefs.move(g.id, cCode, 1)} disabled={n === items.length - 1} aria-label={`Move ${cCode} down in ${g.label}`}>
                                  ↓
                                </button>
                                <button type="button" onClick={() => prefs.toggle(g.id, cCode)} aria-label={`Remove ${cCode} from ${g.label}`}>
                                  ✕
                                </button>
                              </span>
                            </li>
                          );
                        })}
                      </ol>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <p className="count">
          <span>
            {list.length} of {data.courses.length} courses
          </span>
          {f.can && !profile.has && (
            <button type="button" className="link" onClick={onDetails}>
              Add your details to check eligibility
            </button>
          )}
          {anyFilter(f) && (
            <button type="button" className="link" onClick={() => setF({ ...NO_FILTERS, sort: f.sort })}>
              Clear filters
            </button>
          )}
        </p>

        <ul className="rows" aria-label="Courses">
          {list.length === 0 && <li className="empty">No course matches these filters. Try removing a slot or a department.</li>}
          {list.map((c) => {
            const s = summary.get(c.code)!;
            const inPlan = plan.has(c.code);
            const profs = allInstructors(c);
            const v = verdicts.get(c.code);
            const pre = data.preregByCode.get(c.code);
            const listTags = f.list && f.list !== "custom" ? courseListTags(c.code, f.list) : [];
            return (
              <li key={c.code} className={`row ${code === c.code ? "row--on" : ""}`}>
                <a className="row__main" href={link(c.code)}>
                  <span className="row__code">
                    {c.code}
                    {v && <EligBadge v={v} />}
                  </span>
                  <span className="row__name">
                    <span>
                      {c.name}
                      {listTags.map((t) => (
                        <span key={t} className="tag">
                          {t}
                        </span>
                      ))}
                      {pre?.map((e) => (
                        <span key={e.group.id} className="tag">
                          {e.group.id === "high-demand" ? "High-demand" : e.group.name}
                        </span>
                      ))}
                    </span>
                    <span className="row__sub">
                      {profs.slice(0, 2).join(", ") || "Instructor not listed"}
                      {profs.length > 2 ? ` +${profs.length - 2}` : ""}
                    </span>
                  </span>
                  <span className="row__slot">{slotLabel(allSlots(c))}</span>
                  <span className="row__cr">{c.credits ? `${c.credits} cr` : ""}</span>
                  <span className="row__grade">
                    <GradeStrip counts={s.counts} />
                    <span className="row__mean">{s.mean != null ? fmtMean(s.mean) : ""}</span>
                  </span>
                </a>
                <div className="row__acts">
                  <div className="row__prefs">
                    {PREF_GROUPS.map((g) => {
                      const r = prefs.rank(g.id, c.code);
                      return (
                        <button
                          key={g.id}
                          type="button"
                          className={`prefbtn ${r > 0 ? "prefbtn--on" : ""}`}
                          onClick={() => prefs.toggle(g.id, c.code)}
                          aria-pressed={r > 0}
                          aria-label={r > 0 ? `Remove ${c.code} from ${g.label}` : `Add ${c.code} to ${g.label}`}
                          title={g.label}
                        >
                          {r > 0 ? `${g.short} #${r}` : g.short}
                        </button>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    className={`add ${inPlan ? "add--on" : ""}`}
                    onClick={() => plan.toggle(c.code)}
                    aria-label={inPlan ? `Remove ${c.code} from plan` : `Add ${c.code} to plan`}
                    title={inPlan ? "In your plan" : "Add to plan"}
                  >
                    {inPlan ? "✓" : "+"}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      {selected && (
        <aside className="courses__side">
          <CourseDetail key={selected.code} course={selected} data={data} plan={plan} prefs={prefs} profile={profile} onDetails={onDetails} link={link} onClose={() => (window.location.hash = link())} />
        </aside>
      )}
    </div>
  );
}

