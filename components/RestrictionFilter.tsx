"use client";
import { useEffect, useId, useRef, useState } from "react";
import type { ConsentFilter, Filters, PrereqFilter, RestrictionMode } from "@/lib/filters";
import { evaluateRestrictions } from "@/lib/profile";
import type { Course, Profile } from "@/lib/types";

export type RestrictionValues = Pick<Filters, "rmode" | "rBatch" | "rDept" | "rProg" | "prereq" | "consent">;

const MODE_LABELS: Record<RestrictionMode, string> = {
  "": "Any restrictions",
  none: "No restriction rules",
  has: "Has restriction rules",
  allow: "Allowed",
  allow_override: "Allowed or overridable",
  override: "Overridable",
  deny: "Denied / restricted",
};

export function matchesRestrictions(c: Course, f: RestrictionValues, profile: Profile): boolean {
  if (f.prereq === "none" && c.prerequisites) return false;
  if (f.prereq === "has" && !c.prerequisites) return false;
  const isConsentReq = c.instructorConsent === "Required" || c.instructorConsent === "Conditional";
  if (f.consent === "none" && isConsentReq) return false;
  if (f.consent === "req" && !isConsentReq) return false;

  const rs = c.restrictions ?? [];
  if (f.rmode === "none") return rs.length === 0;
  if (f.rmode === "has") return rs.length > 0;

  const hasAudience = Boolean(f.rBatch || f.rDept || f.rProg);
  const mode = f.rmode || (hasAudience ? "allow" : "");
  if (!mode) return true;

  const hasProfileTarget = Boolean(profile.batch || profile.dept || profile.program);
  if (mode === "override" && !hasAudience && !hasProfileTarget) {
    return rs.some((r) => r.overridable);
  }

  const target = hasAudience ? { batch: f.rBatch, dept: f.rDept, program: f.rProg } : profile;
  const { outcome } = evaluateRestrictions(rs, target);
  if (mode === "allow") return outcome === "none" || outcome === "allow";
  if (mode === "allow_override") return outcome !== "deny";
  if (mode === "override") return outcome === "override";
  if (mode === "deny") return outcome === "deny";
  return true;
}

export function RestrictionFilter({
  value,
  onChange,
  batches,
  depts,
  programs,
  profile,
  hasProfile,
}: {
  value: RestrictionValues;
  onChange: (patch: Partial<Filters>) => void;
  batches: string[];
  depts: string[];
  programs: string[];
  profile: Profile;
  hasProfile: boolean;
}) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => box.current && !box.current.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && (e.stopPropagation(), setOpen(false));
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", esc, true);
    return () => {
      document.removeEventListener("mousedown", away);
      document.removeEventListener("keydown", esc, true);
    };
  }, [open]);

  const activeCount = [value.rmode, value.rBatch || value.rDept || value.rProg ? "aud" : "", value.prereq, value.consent].filter(Boolean).length;
  const summaryParts: string[] = [];
  if (value.rmode) summaryParts.push(MODE_LABELS[value.rmode]);
  if (value.rProg) summaryParts.push(value.rProg);
  else if (value.rDept) summaryParts.push(value.rDept);
  else if (value.rBatch) summaryParts.push(`Batch ${value.rBatch}`);
  if (value.prereq === "none") summaryParts.push("No prereqs");
  else if (value.prereq === "has") summaryParts.push("Has prereqs");
  if (value.consent === "none") summaryParts.push("No consent");
  else if (value.consent === "req") summaryParts.push("Consent req.");

  const btnText = activeCount === 0 ? "Restrictions" : summaryParts.length <= 2 ? summaryParts.join(" · ") : `${activeCount} restrictions`;

  const setAudience = (patch: Partial<Pick<Filters, "rBatch" | "rDept" | "rProg">>) => {
    const next = { rBatch: value.rBatch, rDept: value.rDept, rProg: value.rProg, ...patch };
    const hasAud = Boolean(next.rBatch || next.rDept || next.rProg);
    onChange({
      ...patch,
      ...(!value.rmode && hasAud ? { rmode: "allow" } : {}),
    });
  };

  const clear = () => onChange({ rmode: "", rBatch: "", rDept: "", rProg: "", prereq: "", consent: "" });

  return (
    <div className="pick" ref={box}>
      <button
        type="button"
        className={`pick__btn ${activeCount ? "pick__btn--on" : ""}`}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((x) => !x)}
        aria-label={`Restrictions: ${btnText}`}
      >
        <span>{btnText}</span>
        <span aria-hidden>▾</span>
      </button>
      {open && (
        <div className="pick__pop rfilter__pop" id={id} role="group" aria-label="Restriction filters">
          <div className="pick__bar">
            <span>{activeCount ? `${activeCount} active` : "Filter by restrictions"}</span>
            {activeCount > 0 && (
              <button type="button" className="link" onClick={clear}>
                Clear
              </button>
            )}
          </div>

          <div className="rfilter__fields">
            <label className="rfilter__field">
              <span>Rule status</span>
              <select value={value.rmode} onChange={(e) => onChange({ rmode: e.target.value as RestrictionMode })}>
                <option value="">Any</option>
                <option value="none">No restriction rules</option>
                <option value="has">Has restriction rules</option>
                <option value="allow">Allowed (open)</option>
                <option value="allow_override">Allowed or overridable</option>
                <option value="override">Overridable</option>
                <option value="deny">Denied / restricted</option>
              </select>
            </label>

            <div className="rfilter__sub">
              <span>Check rules for</span>
              {hasProfile && (
                <button
                  type="button"
                  className="link"
                  onClick={() =>
                    setAudience({
                      rBatch: profile.batch,
                      rDept: profile.dept,
                      rProg: profile.program,
                    })
                  }
                >
                  Use My details
                </button>
              )}
            </div>

            <label className="rfilter__field">
              <span>Batch</span>
              <select value={value.rBatch} onChange={(e) => setAudience({ rBatch: e.target.value })}>
                <option value="">Any batch</option>
                {batches.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </label>

            <label className="rfilter__field">
              <span>Department</span>
              <select value={value.rDept} onChange={(e) => setAudience({ rDept: e.target.value })}>
                <option value="">Any department</option>
                {depts.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </label>

            <label className="rfilter__field">
              <span>Programme</span>
              <select value={value.rProg} onChange={(e) => setAudience({ rProg: e.target.value })}>
                <option value="">Any programme</option>
                {programs.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </label>

            <label className="rfilter__field">
              <span>Prerequisites</span>
              <select value={value.prereq} onChange={(e) => onChange({ prereq: e.target.value as PrereqFilter })}>
                <option value="">Any</option>
                <option value="none">No prerequisites</option>
                <option value="has">Has prerequisites</option>
              </select>
            </label>

            <label className="rfilter__field">
              <span>Instructor consent</span>
              <select value={value.consent} onChange={(e) => onChange({ consent: e.target.value as ConsentFilter })}>
                <option value="">Any</option>
                <option value="none">Not required</option>
                <option value="req">Required / Conditional</option>
              </select>
            </label>
          </div>
        </div>
      )}
    </div>
  );
}
