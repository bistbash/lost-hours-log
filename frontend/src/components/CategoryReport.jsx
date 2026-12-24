import React, { useMemo, useState } from "react";
import { ChevronDown, Download } from "lucide-react";
import { fmt, inRange, monthPresets, pct, sumHours } from "../lib/stats.js";
import { CATEGORY_SETS, UNSORTED, categoryRows } from "../lib/categories.js";
import { RangeBar } from "./ui.jsx";

function exportCSV(tables, total, period) {
  const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const lines = tables.flatMap(({ set, rows }) => [
    [set.title],
    ["קטגוריה", "מורים", "מדריכים", 'סה"כ שעות', "חלק מהשעות"],
    ...rows.map((r) => [r.name, fmt(r.teachers), fmt(r.instructors), fmt(r.total), pct(r.total, total.all)]),
    ['סה"כ', fmt(total.teachers), fmt(total.instructors), fmt(total.all), "100%"],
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

function CategoryTable({ set, rows, total }) {
  const [openId, setOpenId] = useState(null);
  const unsorted = rows.find((r) => r.id === UNSORTED);
  return (
    <section>
      <h4 className="thc-team-section">{set.title}</h4>
      <div className="thc-table-wrap">
        <table className="thc-table thc-cat-table">
          <thead><tr><th>קטגוריה</th><th>מורים</th><th>מדריכים</th><th>סה"כ שעות</th><th>חלק</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <React.Fragment key={r.id}>
                <tr className={r.id === UNSORTED ? "is-unsorted" : ""}>
                  <td>
                    {r.items.length > 0 ? (
                      <button type="button" className="thc-link thc-cat-name" aria-expanded={openId === r.id} onClick={() => setOpenId(openId === r.id ? null : r.id)}>
                        {r.name} <ChevronDown size={14} aria-hidden="true" />
                      </button>
                    ) : r.name}
                  </td>
                  <td className="thc-num">{fmt(r.teachers)}</td>
                  <td className="thc-num">{fmt(r.instructors)}</td>
                  <td className="thc-num"><b>{fmt(r.total)}</b></td>
                  <td className="thc-num">{pct(r.total, total.all)}</td>
                </tr>
                {openId === r.id && (
                  <tr className="thc-cat-items">
                    <td colSpan={5}><ul>{r.items.map((it) => <li key={it.name}>{it.name} <b>{fmt(it.hours)}</b></li>)}</ul></td>
                  </tr>
                )}
              </React.Fragment>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td>סה"כ</td>
              <td className="thc-num">{fmt(total.teachers)}</td>
              <td className="thc-num">{fmt(total.instructors)}</td>
              <td className="thc-num">{fmt(total.all)}</td>
              <td className="thc-num">100%</td>
            </tr>
          </tfoot>
        </table>
      </div>
      {unsorted && <p className="thc-muted">יש {set.many} בלי קטגוריה. השיוך נעשה בהגדרות, תחת "{set.menuLabel}".</p>}
    </section>
  );
}

/** Lost hours by subject category and by reason category. Both tables add up to the same total. */
export default function CategoryReport({ teacherEntries, instructorEntries, settings }) {
  const [range, setRange] = useState({ from: "", to: "" });
  const presets = useMemo(() => monthPresets([...teacherEntries, ...instructorEntries]), [teacherEntries, instructorEntries]);
  const preset = presets.find((p) => p.from === range.from && p.to === range.to);
  const period = preset ? (preset.from && preset.label) : [range.from, range.to].filter(Boolean).join("-עד-"); // For the file name.
  const { tables, total } = useMemo(() => {
    const teachers = inRange(teacherEntries, range.from, range.to);
    const instructors = inRange(instructorEntries, range.from, range.to);
    const t = sumHours(teachers);
    const i = sumHours(instructors);
    return {
      tables: CATEGORY_SETS.map((set) => ({ set, rows: categoryRows(set, settings[set.id], teachers, instructors) })),
      total: { teachers: t, instructors: i, all: t + i },
    };
  }, [teacherEntries, instructorEntries, settings, range]);

  return (
    <div className="thc-card">
      <h3>סיכום לפי קטגוריות</h3>
      <div className="thc-reports-toolbar thc-cat-toolbar">
        <RangeBar presets={presets} from={range.from} to={range.to} onChange={(from, to) => setRange({ from, to })} />
        {total.all > 0 && <button className="thc-ghost-btn" onClick={() => exportCSV(tables, total, period)}><Download size={15} /> ייצוא ל-CSV</button>}
      </div>
      {total.all === 0 ? (
        <p className="thc-empty">אין נתונים להצגה בטווח שנבחר.</p>
      ) : (
        <div className="thc-cat-grid">
          {tables.map(({ set, rows }) => <CategoryTable key={set.id} set={set} rows={rows} total={total} />)}
        </div>
      )}
    </div>
  );
}
