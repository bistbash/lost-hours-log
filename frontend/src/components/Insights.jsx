import React, { useMemo, useState } from "react";
import { CalendarDays, CalendarRange, Flame, Layers, School, Sparkles, Target, TrendingDown, TrendingUp, UserCheck, Users } from "lucide-react";
import { findInsights } from "../lib/insights.js";
import { monthPresets } from "../lib/stats.js";

const ICONS = {
  reason: Target, category: Layers, month: CalendarRange, change: TrendingUp, unusual: Sparkles,
  wide: Users, days: Flame, weekday: CalendarDays, class: School, filled: UserCheck,
};

/** Conclusions the system draws from the records, for the whole year or for one month. */
export default function Insights({ entries, settings }) {
  const [month, setMonth] = useState("");
  const months = useMemo(() => monthPresets(entries), [entries]);
  const current = months.some((m) => m.id === month) ? month : "";
  const { note, items } = useMemo(
    () => findInsights(entries, { month: current, reasonCategories: settings.reasonCategories }),
    [entries, current, settings.reasonCategories],
  );
  if (!entries.length) return null;
  return (
    <div className="thc-card">
      <h3>תובנות</h3>
      <div className="thc-reports-toolbar">
        <div className="thc-seg thc-range-presets thc-insight-months">
          {months.map((m) => {
            const id = m.id === "all" ? "" : m.id;
            return <button key={m.id} type="button" className={current === id ? "active" : ""} aria-pressed={current === id} onClick={() => setMonth(id)}>{m.label}</button>;
          })}
        </div>
      </div>
      {items.length === 0 && <p className="thc-empty">אין עדיין מספיק רשומות כדי להסיק מסקנות.</p>}
      <ul className="thc-insights">
        {items.map((it) => {
          const Icon = it.down ? TrendingDown : ICONS[it.id];
          return (
            <li key={it.id}>
              <Icon size={18} aria-hidden="true" />
              <div><b>{it.title}</b><p>{it.text}</p></div>
            </li>
          );
        })}
      </ul>
      <p className="thc-muted">{note} התובנות מחושבות מהרשומות עצמן, לפי הסיבות שנרשמו.</p>
    </div>
  );
}
