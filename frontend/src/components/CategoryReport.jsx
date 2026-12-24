import React, { useMemo, useState } from "react";
import { ChevronDown, Download } from "lucide-react";
import { fmt, inRange, monthPresets, pct } from "../lib/stats.js";
import { CATEGORY_SETS, FALLBACK, categoryTable } from "../lib/categories.js";
import { RangeBar } from "./ui.jsx";

function exportCSV(tables, period) {
  const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const lines = tables.flatMap(({ set, columns, rows, total }) => [
    [set.title],
    ["חודש", ...columns.map((c) => c.name), 'סה"כ'],
    ...rows.map((r) => [r.label, ...columns.map((c) => fmt(r.hours[c.id])), fmt(r.total)]),
    ['סה"כ', ...columns.map((c) => fmt(c.total)), fmt(total)],
    ["חלק מהשעות", ...columns.map((c) => pct(c.total, total)), "100%"],
    [],
  ]);
  const blob = new Blob([`\uFEFF${lines.map((l) => l.map(esc).join(",")).join("\n")}`], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `סיכום-קטגוריות${period ? `-${period}` : ""}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

/** Months down the side, categories across the top. A category's title opens what it is made of. */
function CategoryTable({ set, columns, rows, total, unsorted }) {
  const [openId, setOpenId] = useState(null);
  const open = columns.find((c) => c.id === openId && c.items.length > 0);
  const fallback = columns.find((c) => c.id === FALLBACK).name;
  return (
    <section>
      <h4 className="thc-team-section">{set.title}</h4>
      <div className="thc-table-wrap">
        <table className="thc-table thc-cat-table">
          <thead>
            <tr>
              <th>חודש</th>
              {columns.map((c) => (
                <th key={c.id}>
                  {c.items.length > 0 ? (
                    <button type="button" className="thc-link thc-cat-name" aria-expanded={open === c} title="ממה הקטגוריה מורכבת" onClick={() => setOpenId(open === c ? null : c.id)}>
                      {c.name} <ChevronDown size={13} aria-hidden="true" />
                    </button>
                  ) : c.name}
                </th>
              ))}
              <th>סה"כ</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td>{r.label}</td>
                {columns.map((c) => <td key={c.id} className="thc-num">{fmt(r.hours[c.id])}</td>)}
                <td className="thc-num"><b>{fmt(r.total)}</b></td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td>סה"כ</td>
              {columns.map((c) => <td key={c.id} className="thc-num">{fmt(c.total)}</td>)}
              <td className="thc-num">{fmt(total)}</td>
            </tr>
            <tr className="thc-cat-share">
              <td>חלק</td>
              {columns.map((c) => <td key={c.id} className="thc-num">{pct(c.total, total)}</td>)}
              <td className="thc-num">100%</td>
            </tr>
          </tfoot>
        </table>
      </div>
      {open && (
        <div className="thc-cat-items">
          <b>{open.name}:</b>
          <ul>{open.items.map((it) => <li key={it.name}>{it.name} <b>{fmt(it.hours)}</b></li>)}</ul>
        </div>
      )}
      {unsorted > 0 && <p className="thc-muted">"{fallback}" כולל גם {fmt(unsorted)} שעות של {set.many} שעדיין לא שויכו. השיוך נעשה בהגדרות, תחת "{set.menuLabel}".</p>}
    </section>
  );
}

/** Lost hours of all the staff per month, by subject category and by reason category. Both tables add up to the same total. */
export default function CategoryReport({ teacherEntries, instructorEntries, settings }) {
  const [range, setRange] = useState({ from: "", to: "" });
  const everyone = useMemo(() => [...teacherEntries, ...instructorEntries], [teacherEntries, instructorEntries]);
  const presets = useMemo(() => monthPresets(everyone), [everyone]);
  const preset = presets.find((p) => p.from === range.from && p.to === range.to);
  const period = preset ? (preset.from && preset.label) : [range.from, range.to].filter(Boolean).join("-עד-"); // For the file name.
  const tables = useMemo(() => {
    const entries = inRange(everyone, range.from, range.to);
    return CATEGORY_SETS.map((set) => ({ set, ...categoryTable(set, settings[set.id], entries) }));
  }, [everyone, settings, range]);
  const isEmpty = tables[0].rows.length === 0;

  return (
    <div className="thc-card">
      <h3>סיכום לפי קטגוריות</h3>
      <div className="thc-reports-toolbar thc-cat-toolbar">
        <RangeBar presets={presets} from={range.from} to={range.to} onChange={(from, to) => setRange({ from, to })} />
        {!isEmpty && <button className="thc-ghost-btn" onClick={() => exportCSV(tables, period)}><Download size={15} /> ייצוא ל-CSV</button>}
      </div>
      {isEmpty ? (
        <p className="thc-empty">אין נתונים להצגה בטווח שנבחר.</p>
      ) : (
        <div className="thc-cat-grid">
          {tables.map((t) => <CategoryTable key={t.set.id} {...t} />)}
        </div>
      )}
    </div>
  );
}
