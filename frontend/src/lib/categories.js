import { hoursOf, monthKey, monthPresets } from "./stats.js";

/**
 * Categories for the yearly summary. Each subject and each reason belongs to one category at most, so the
 * categories always add up to the total. Settings hold { [subject or reason]: category id }.
 */
export const CATEGORY_SETS = [
  {
    id: "subjectCategories",
    field: "subject",
    title: "לפי מקצועות",
    menuLabel: "קטגוריות מקצועות",
    one: "מקצוע",
    many: "מקצועות",
    lists: ["subjects"],
    categories: [
      { id: "math", name: "מתמטיקה" },
      { id: "english", name: "אנגלית" },
      { id: "humanities", name: "רבי מלל" },
      { id: "technology", name: "טכנולוגי" },
      { id: "other", name: "אחר" },
    ],
  },
  {
    id: "reasonCategories",
    field: "reason",
    title: "לפי סיבות ביטול",
    menuLabel: "קטגוריות סיבות",
    one: "סיבה",
    many: "סיבות",
    lists: ["teacherReasons", "instructorReasons"],
    categories: [
      { id: "sick", name: "מחלה כללי" },
      { id: "exam", name: "מבחן/בוחן" },
      { id: "guard", name: "שמירות" },
      { id: "events", name: "אירועים" },
      { id: "other", name: "אחר" },
    ],
  },
];

/** Where hours count when their subject or reason has no category yet. */
export const FALLBACK = "other";

/** Everything that can be put in a category: the settings lists, and names that only old records still use. */
export function categoryItems(set, settings, entries) {
  return [...new Set([...set.lists.flatMap((l) => settings[l]), ...entries.map((e) => e[set.field])].filter(Boolean))];
}

/**
 * Hours per month and category. `rows`: [{ id, label, hours: { category id: hours }, total }], oldest month first;
 * `columns`: the categories with their total and what they are made of; `unsorted`: hours counted in FALLBACK
 * only because their subject or reason has no category yet.
 */
export function categoryTable(set, map, entries) {
  const columns = set.categories.map((c) => ({ ...c, total: 0, items: new Map() }));
  const byId = new Map(columns.map((c) => [c.id, c]));
  const rows = monthPresets(entries).slice(1).map(({ id, label }) => ({ id, label, hours: Object.fromEntries(columns.map((c) => [c.id, 0])), total: 0 }));
  const byMonth = new Map(rows.map((r) => [r.id, r]));
  let unsorted = 0;
  for (const e of entries) {
    const h = hoursOf(e);
    const item = e[set.field] || "לא צוין";
    const sorted = byId.get(map[e[set.field]]);
    const column = sorted || byId.get(FALLBACK);
    const row = byMonth.get(monthKey(e.date));
    if (!sorted) unsorted += h;
    column.total += h;
    column.items.set(item, (column.items.get(item) || 0) + h);
    row.hours[column.id] += h;
    row.total += h;
  }
  return {
    rows,
    unsorted,
    total: columns.reduce((s, c) => s + c.total, 0),
    columns: columns.map((c) => ({ ...c, items: [...c.items].map(([name, hours]) => ({ name, hours })).sort((a, b) => b.hours - a.hours) })),
  };
}
