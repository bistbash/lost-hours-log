import React, { useEffect, useMemo, useRef, useState } from "react";
import { Bar, CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AlertTriangle, ArrowLeftRight, Download, Search, X } from "lucide-react";
import { BarList, Kpi, RangeBar, axisTick, legendStyle, numTick, tooltipStyle } from "./ui.jsx";
import {
  DAY_NAMES, byClass, byWeekday, fmt, groupHours, inRange, matchNames, monthKey, monthKeyLabel, monthsSpan, people, pct, searchKey, substitutes, sumHours,
} from "../lib/stats.js";

const NAVY = "var(--chart-main)";
const AVG_COLOR = "var(--chart-instructors)";

function exportPersonCSV(name, entries) {
  const headers = ["שם", "מקצוע", "שכבה", "מספר כיתה", "תאריך", "יום", "שעות", "סיבה", "הערה", "מילוי מקום"];
  const esc = (v) => `"${(v ?? "").toString().replace(/"/g, '""')}"`;
  const rows = entries.map((e) => [e.name, e.subject, e.grade, e.parallel, e.date, DAY_NAMES[new Date(`${e.date}T00:00:00`).getDay()] || "", e.hours, e.reason, e.comment, e.substitute].map(esc).join(","));
  const blob = new Blob([`﻿${headers.join(",")}\n${rows.join("\n")}`], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${name}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

/**
 * One person at a time: a searchable, alphabetically indexed list of every teacher / instructor (including
 * those with no lost hours), and the selected person's profile compared with the rest of the staff.
 */
export default function PeopleTab({ teacherEntries, instructorEntries, settings, focus, alertThreshold, onMovePerson }) {
  const [kind, setKind] = useState(focus?.kind || "teachers");
  const [selected, setSelected] = useState(focus?.name || "");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("hours");
  const [range, setRange] = useState({ from: "", to: "" });
  const [moved, setMoved] = useState(null); // { name, kind, count }: the last move, shown on that card
  const listRef = useRef(null);

  useEffect(() => {
    if (!focus?.name) return;
    setKind(focus.kind);
    setSelected(focus.name);
    setQuery("");
  }, [focus]);

  const all = kind === "teachers" ? teacherEntries : instructorEntries;
  const roster = kind === "teachers" ? settings.teacherNames : settings.instructorNames;
  const scoped = useMemo(() => inRange(all, range.from, range.to), [all, range]);
  const ranked = useMemo(() => people(scoped), [scoped]);
  const totalScoped = sumHours(scoped);
  // Filling in crosses the two lists: a teacher can fill in for an instructor and the other way round.
  const fills = useMemo(
    () => inRange([...teacherEntries, ...instructorEntries], range.from, range.to).filter((e) => e.substitute),
    [teacherEntries, instructorEntries, range],
  );

  // Everyone on the roster or with entries; people with no lost hours are listed too.
  const rows = useMemo(() => {
    const byName = new Map(ranked.map((p, i) => [p.name, { ...p, rank: i + 1 }]));
    for (const n of roster) if (!byName.has(n)) byName.set(n, { name: n, hours: 0, count: 0, last: "", rank: null });
    const list = [...byName.values()];
    const names = matchNames(list.map((p) => p.name), query);
    const order = new Map(names.map((n, i) => [n, i]));
    const filtered = list.filter((p) => order.has(p.name));
    if (query) return filtered.sort((a, b) => order.get(a.name) - order.get(b.name));
    return sort === "hours"
      ? filtered.sort((a, b) => b.hours - a.hours || a.name.localeCompare(b.name, "he"))
      : filtered.sort((a, b) => a.name.localeCompare(b.name, "he"));
  }, [ranked, roster, query, sort]);

  const letters = useMemo(() => {
    const set = new Set(rows.map((p) => searchKey(p.name)[0]).filter(Boolean));
    return [...set].sort((a, b) => a.localeCompare(b, "he"));
  }, [rows]);

  /** Scrolls only the list (never the page) so `el` sits at its top, or just into view. */
  const scrollList = (el, mode) => {
    const list = listRef.current;
    if (!list || !el) return;
    const top = el.getBoundingClientRect().top - list.getBoundingClientRect().top + list.scrollTop;
    if (mode === "start") list.scrollTo({ top, behavior: "smooth" });
    else if (top < list.scrollTop || top + el.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTo({ top: top - list.clientHeight / 3 });
  };

  const jumpTo = (letter) => {
    setSort("name");
    setQuery("");
    requestAnimationFrame(() => {
      scrollList(listRef.current?.querySelector(`[data-letter="${letter}"]`), "start");
    });
  };

  // Keep the selected person in view when the list changes (e.g. after arriving from another tab).
  useEffect(() => {
    if (!selected || !listRef.current) return;
    scrollList(listRef.current.querySelector(`[data-name="${CSS.escape(selected)}"]`), "nearest");
  }, [selected, kind]); // eslint-disable-line

  const firstOfLetter = new Set();
  const seenLetter = new Set();
  if (sort === "name" && !query) {
    for (const p of rows) {
      const l = searchKey(p.name)[0];
      if (!seenLetter.has(l)) { seenLetter.add(l); firstOfLetter.add(p.name); }
    }
  }

  return (
    <div className="thc-people">
      <div className="thc-card thc-filters">
        <div className="thc-seg">
          {[["teachers", "מורים"], ["instructors", "מדריכים"]].map(([v, l]) => (
            <button key={v} className={kind === v ? "active" : ""} onClick={() => { setKind(v); setSelected(""); setQuery(""); }}>{l}</button>
          ))}
        </div>
        <RangeBar from={range.from} to={range.to} onChange={(from, to) => setRange({ from, to })} />
      </div>

      <div className="thc-people-layout">
        <aside className="thc-card thc-people-list">
          <div className="thc-people-search">
            <Search size={15} aria-hidden="true" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="חיפוש לפי שם פרטי או משפחה…" aria-label="חיפוש איש צוות"
              onKeyDown={(e) => { if (e.key === "Enter" && rows[0]) setSelected(rows[0].name); }} />
            {query && <button type="button" className="thc-picker-clear" aria-label="ניקוי" onClick={() => setQuery("")}><X size={13} /></button>}
          </div>
          <div className="thc-people-sort">
            <span className="thc-muted">{rows.length} {kind === "teachers" ? "מורים" : "מדריכים"}</span>
            <div className="thc-seg thc-seg-sm">
              <button className={sort === "hours" ? "active" : ""} onClick={() => setSort("hours")}>לפי שעות</button>
              <button className={sort === "name" ? "active" : ""} onClick={() => setSort("name")}>א-ב</button>
            </div>
          </div>
          <nav className="thc-alpha" aria-label="קפיצה לאות">
            {letters.map((l) => <button key={l} type="button" onClick={() => jumpTo(l)}>{l}</button>)}
          </nav>
          <ul className="thc-people-items" ref={listRef}>
            {rows.length === 0 && <li className="thc-muted" style={{ padding: 12 }}>לא נמצא שם שמתאים לחיפוש.</li>}
            {rows.map((p) => (
              <li key={p.name} data-name={p.name} data-letter={firstOfLetter.has(p.name) ? searchKey(p.name)[0] : undefined}>
                {firstOfLetter.has(p.name) && <div className="thc-alpha-head">{searchKey(p.name)[0]}</div>}
                <button type="button" className={`thc-person-row${selected === p.name ? " is-selected" : ""}${p.hours ? "" : " is-zero"}`} onClick={() => setSelected(p.name)}>
                  <span className="thc-person-name">
                    {p.hours >= alertThreshold && <AlertTriangle size={13} className="thc-name-flag" aria-label="מעל סף ההתראה" />}
                    {p.name}
                  </span>
                  <span className="thc-person-hours">{p.hours ? fmt(p.hours) : "—"}</span>
                  <span className="thc-person-bar" style={{ width: `${ranked[0] ? (p.hours / ranked[0].hours) * 100 : 0}%` }} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </aside>

        <section className="thc-people-profile">
          {selected ? (
            <>
              {moved && moved.name === selected && moved.kind === kind && (
                <p className="thc-move-done" role="status">{selected} הועבר/ה {KIND_WORDS[kind].to} עם {moved.count === 1 ? "רשומה אחת" : `${moved.count} רשומות`}.</p>
              )}
              {onMovePerson && (
                <MovePerson
                  key={`${kind}:${selected}`}
                  name={selected}
                  kind={kind}
                  entries={all.filter((e) => e.name === selected)}
                  onMove={async () => {
                    const res = await onMovePerson(kind, selected);
                    if (res) {
                      const to = kind === "teachers" ? "instructors" : "teachers";
                      setMoved({ name: selected, kind: to, count: res.moved });
                      setKind(to);
                    }
                    return res;
                  }}
                />
              )}
              <Profile name={selected} all={all} scoped={scoped} fills={fills} ranked={ranked} totalScoped={totalScoped} alertThreshold={alertThreshold} kindLabel={kind === "teachers" ? "המורים" : "המדריכים"} />
            </>
          ) : (
            <div className="thc-card"><p className="thc-empty">בחרו איש צוות מהרשימה (אפשר להקליד שם, או לקפוץ לאות) כדי לראות את הכרטיס האישי.</p></div>
          )}
        </section>
      </div>
    </div>
  );
}

const KIND_WORDS = {
  teachers: { list: "המורים", to: "למורים", from: "מהמורים" },
  instructors: { list: "המדריכים", to: "למדריכים", from: "מהמדריכים" },
};

/** Moves someone who changed role (an instructor who became a teacher, or back), with all their records. */
function MovePerson({ name, kind, entries, onMove }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const to = kind === "teachers" ? "instructors" : "teachers";
  const hours = sumHours(entries);
  const what = entries.length === 0
    ? "אין לו/ה רשומות, אז רק השם יעבור"
    : `${entries.length === 1 ? "רשומה אחת" : `${entries.length} רשומות`} (${hours === 1 ? "שעה אחת" : `${fmt(hours)} שעות`}, מכל התאריכים) יעברו לרשומות ${KIND_WORDS[to].list}`;
  if (!open) {
    return (
      <div className="thc-move-bar">
        <button type="button" className="thc-ghost-btn" onClick={() => setOpen(true)}>
          <ArrowLeftRight size={14} /> העברה {KIND_WORDS[to].to}
        </button>
      </div>
    );
  }
  return (
    <div className="thc-confirm-box thc-move-box">
      <p>
        להעביר את <b>{name}</b> {KIND_WORDS[kind].from} {KIND_WORDS[to].to}? {what}, והשם יעבור לרשימת {KIND_WORDS[to].list} וגם בצוותים.
        מילויי מקום שלו/ה נשארים כמו שהם. אפשר להחזיר בכל רגע באותו כפתור.
      </p>
      <div className="thc-confirm-actions">
        <button type="button" className="thc-primary-btn" disabled={busy} onClick={async () => {
          setBusy(true);
          const res = await onMove();
          setBusy(false);
          if (!res) setOpen(false);
        }}>{busy ? "מעביר..." : `העברה ${KIND_WORDS[to].to}`}</button>
        <button type="button" className="thc-ghost-btn" disabled={busy} onClick={() => setOpen(false)}>ביטול</button>
      </div>
    </div>
  );
}

function Profile({ name, all, scoped, fills, ranked, totalScoped, alertThreshold, kindLabel }) {
  const myFills = useMemo(() => fills.filter((e) => e.substitute === name).sort((a, b) => (b.date || "").localeCompare(a.date || "")), [fills, name]);
  const fillRanks = useMemo(() => substitutes(fills), [fills]);
  const fillHours = sumHours(myFills);
  const fillRank = fillRanks.findIndex((p) => p.name === name) + 1;
  const fillKpi = (
    <Kpi
      label="שעות מילוי מקום"
      value={fmt(fillHours)}
      sub={myFills.length ? `${myFills.length === 1 ? "פעם אחת" : `${myFills.length} פעמים`} · מקום ${fillRank} מתוך ${fillRanks.length} ממלאי מקום` : "עדיין לא נרשם מילוי מקום"}
    />
  );
  const fillCard = myFills.length > 0 && <FillsCard fills={myFills} hours={fillHours} />;
  const mine = useMemo(() => scoped.filter((e) => e.name === name).sort((a, b) => (b.date || "").localeCompare(a.date || "")), [scoped, name]);
  const hours = sumHours(mine);
  const rank = ranked.findIndex((p) => p.name === name) + 1;
  const avgPerPerson = ranked.length ? totalScoped / ranked.length : 0;

  // Monthly: this person vs. the average of everyone with lost hours that month (same unit: hours).
  const monthly = useMemo(() => monthsSpan(scoped).map((k) => {
    const month = scoped.filter((e) => monthKey(e.date) === k);
    const peopleThatMonth = new Set(month.map((e) => e.name)).size;
    return {
      month: monthKeyLabel(k),
      mine: sumHours(month.filter((e) => e.name === name)),
      avg: peopleThatMonth ? Math.round((sumHours(month) / peopleThatMonth) * 10) / 10 : 0,
    };
  }), [scoped, name]);

  if (!mine.length) {
    const ever = all.filter((e) => e.name === name).length;
    return (
      <>
        <div className="thc-card">
          <h3 className="thc-profile-name">{name}</h3>
          <p className="thc-empty">{ever ? "אין שעות שאבדו בטווח שנבחר." : "לא נרשמו שעות שאבדו לאיש צוות זה."}</p>
        </div>
        {myFills.length > 0 && <div className="thc-overview-grid thc-kpis">{fillKpi}</div>}
        {fillCard}
      </>
    );
  }

  return (
    <>
      <div className="thc-card thc-profile-head">
        <h3 className="thc-profile-name">
          {hours >= alertThreshold && <AlertTriangle size={17} className="thc-name-flag" aria-hidden="true" />}
          {name}
          {hours >= alertThreshold && <span className="thc-alert-badge">מעל סף {alertThreshold} השעות</span>}
        </h3>
        <button className="thc-ghost-btn" onClick={() => exportPersonCSV(name, mine)}><Download size={14} /> ייצוא רשומות</button>
      </div>

      <div className="thc-overview-grid thc-kpis">
        <Kpi label="שעות שאבדו" value={fmt(hours)} sub={`${pct(hours, totalScoped)} מכלל השעות של ${kindLabel}`} danger={hours >= alertThreshold} />
        <Kpi label="דירוג" value={`${rank}`} sub={`מתוך ${ranked.length} עם שעות שאבדו`} />
        <Kpi label="רשומות" value={mine.length} sub={`ממוצע ${fmt(hours / mine.length)} שעות לרשומה`} />
        <Kpi label="לעומת הממוצע" value={avgPerPerson ? `×${(hours / avgPerPerson).toFixed(1)}` : "—"} sub={`ממוצע לאיש צוות: ${fmt(avgPerPerson)} שעות`} />
        <Kpi label="איבוד שעות אחרון" value={mine[0].date.split("-").reverse().join("/")} sub={DAY_NAMES[new Date(`${mine[0].date}T00:00:00`).getDay()]} />
        {fillKpi}
      </div>

      {fillCard}

      <div className="thc-card">
        <h3>שעות שאבדו לפי חודש</h3>
        <ResponsiveContainer width="100%" height={260}>
          <ComposedChart data={monthly} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
            <XAxis dataKey="month" tick={axisTick} tickLine={false} axisLine={{ stroke: "var(--chart-axis)" }} />
            <YAxis tick={numTick} tickLine={false} axisLine={false} allowDecimals={false} />
            <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "var(--chart-hover)" }} formatter={(v, n) => [`${fmt(v)} שעות`, n]} />
            <Legend iconSize={10} wrapperStyle={legendStyle} />
            <Bar isAnimationActive={false} dataKey="mine" name={name} fill={NAVY} radius={[4, 4, 0, 0]} maxBarSize={44} />
            <Line isAnimationActive={false} dataKey="avg" name={`ממוצע ${kindLabel} באותו חודש`} stroke={AVG_COLOR} strokeWidth={2} strokeDasharray="5 4" dot={{ r: 4, fill: AVG_COLOR, stroke: "var(--chart-gap)", strokeWidth: 2 }} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      <div className="thc-reports-row">
        <div className="thc-card"><h3>סיבות</h3><BarList rows={groupHours(mine, (e) => e.reason)} total={hours} limit={6} /></div>
        <div className="thc-card"><h3>מקצועות</h3><BarList rows={groupHours(mine, (e) => e.subject)} total={hours} limit={6} fill="linear-gradient(90deg, #2E6DA4, #5FA8DC)" /></div>
      </div>
      <div className="thc-reports-row">
        <div className="thc-card"><h3>ימים בשבוע</h3><BarList rows={byWeekday(mine).filter((d) => d.value > 0).sort((a, b) => b.value - a.value)} total={hours} limit={7} fill="linear-gradient(90deg, #3C5A78, #8FBEE0)" /></div>
        <div className="thc-card"><h3>כיתות</h3><BarList rows={byClass(mine)} total={hours} limit={6} fill="linear-gradient(90deg, #C96A1E, #F5B942)" /></div>
      </div>

      <div className="thc-card">
        <h3>כל הרשומות ({mine.length})</h3>
        <div className="thc-table-wrap thc-table-scroll">
          <table className="thc-table">
            <thead><tr><th>תאריך</th><th>יום</th><th>מקצוע</th><th>כיתה</th><th>שעות</th><th>סיבה</th><th>הערה</th><th>מילוי מקום</th></tr></thead>
            <tbody>
              {mine.map((e) => (
                <tr key={e.id}>
                  <td>{e.date.split("-").reverse().join("/")}</td>
                  <td>{DAY_NAMES[new Date(`${e.date}T00:00:00`).getDay()]}</td>
                  <td>{e.subject}</td>
                  <td>{[e.grade, e.parallel].filter(Boolean).join(" ")}</td>
                  <td className="thc-num">{fmt(Number(e.hours))}</td>
                  <td>{e.reason}</td>
                  <td className="thc-comment">{e.comment}</td>
                  <td className="thc-substitute">{e.substitute}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

/** Every time this person filled in for someone. */
function FillsCard({ fills, hours }) {
  return (
    <div className="thc-card">
      <h3>מילוי מקום ({hours === 1 ? "שעה אחת" : `${fmt(hours)} שעות`})</h3>
      <div className="thc-table-wrap thc-table-scroll">
        <table className="thc-table">
          <thead><tr><th>תאריך</th><th>יום</th><th>במקום</th><th>מקצוע</th><th>כיתה</th><th>שעות</th></tr></thead>
          <tbody>
            {fills.map((e) => (
              <tr key={e.id}>
                <td>{e.date.split("-").reverse().join("/")}</td>
                <td>{DAY_NAMES[new Date(`${e.date}T00:00:00`).getDay()]}</td>
                <td>{e.name}</td>
                <td>{e.subject}</td>
                <td>{[e.grade, e.parallel].filter(Boolean).join(" ")}</td>
                <td className="thc-num thc-substitute">{fmt(Number(e.hours))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
