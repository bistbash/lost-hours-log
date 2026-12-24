import { hoursOf } from "./stats.js";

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
      { id: "technology", name: "טכנולוגי" },
      { id: "humanities", name: "רבי מלל" },
      { id: "english", name: "אנגלית" },
      { id: "math", name: "מתמטיקה" },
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
      { id: "other", name: "אחר" },
      { id: "events", name: "אירועים" },
      { id: "guard", name: "שמירות" },
      { id: "exam", name: "מבחן/בוחן" },
      { id: "sick", name: "מחלה כללי" },
    ],
  },
];

export const UNSORTED = "unsorted";

/** Everything that can be put in a category: the settings lists, and names that only old records still use. */
export function categoryItems(set, settings, entries) {
  return [...new Set([...set.lists.flatMap((l) => settings[l]), ...entries.map((e) => e[set.field])].filter(Boolean))];
}

/** One row per category, in the fixed order, then what has no category yet (only when there is any). */
export function categoryRows(set, map, teachers, instructors) {
  const row = (c) => ({ ...c, teachers: 0, instructors: 0, total: 0, items: new Map() });
  const rows = new Map(set.categories.map((c) => [c.id, row(c)]));
  const unsorted = row({ id: UNSORTED, name: "עדיין לא שויך" });
  for (const [kind, list] of [["teachers", teachers], ["instructors", instructors]]) {
    for (const e of list) {
      const r = rows.get(map[e[set.field]]) || unsorted;
      const item = e[set.field] || "לא צוין";
      r[kind] += hoursOf(e);
      r.total += hoursOf(e);
      r.items.set(item, (r.items.get(item) || 0) + hoursOf(e));
    }
  }
  return [...rows.values(), ...(unsorted.items.size ? [unsorted] : [])]
    .map((r) => ({ ...r, items: [...r.items].map(([name, hours]) => ({ name, hours })).sort((a, b) => b.hours - a.hours) }));
}
