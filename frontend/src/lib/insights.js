import { DAY_NAMES, byClass, fmt, filledHours, groupHours, monthKey, monthPresets, pct, sumHours, weekdayIndex } from "./stats.js";
import { CATEGORY_SETS, FALLBACK, categoryTable } from "./categories.js";

/**
 * Conclusions drawn from the records by fixed rules, with no outside service: what the lost hours came from,
 * what stands out and what changed. They say what the records show, never why something happened beyond the
 * recorded reason. A rule that has too little data to be fair stays silent.
 */

const WIDE_PEOPLE = 10; // The same reason on the same day for this many people is one event, not personal cases.
const MIN_HOURS = 20; // Below this there is nothing to conclude.
const REASONS = CATEGORY_SETS.find((s) => s.id === "reasonCategories");

const hoursText = (n) => (n === 1 ? "שעה אחת" : `${fmt(n)} שעות`);
const share = (part, whole) => `${Math.round((part / whole) * 100)}%`;
const dayText = (date) => {
  const [, m, d] = date.split("-").map(Number);
  return `יום ${DAY_NAMES[weekdayIndex(date)]}, ${d}.${m}`;
};
const joined = (parts) => (parts.length < 2 ? parts.join("") : `${parts.slice(0, -1).join(", ")} ו${/^[\u05d0-\u05ea]/.test(parts.at(-1)) ? "" : "-"}${parts.at(-1)}`);
const reasonsText = (list) => joined(list.map((r) => `"${r.name}" (${fmt(r.value)})`));
const known = (list) => list.filter((r) => r.name !== "לא צוין");
const byReason = (list) => groupHours(list, (e) => e.reason);

function mainReasons(list, total) {
  const top = known(byReason(list)).slice(0, 3);
  if (!top.length) return null;
  const rest = top.slice(1);
  return {
    id: "reason",
    title: `הסיבה המובילה: ${top[0].name}`,
    text: `${hoursText(top[0].value)}, ${share(top[0].value, total)} מהשעות שאבדו.${rest.length ? ` אחריה: ${reasonsText(rest)}.` : ""}`,
  };
}

/** The biggest category, once most of the hours have been sorted into categories. */
function mainCategory(list, total, map) {
  const { columns, unsorted } = categoryTable(REASONS, map, list);
  if (unsorted > total / 2) return null;
  const top = columns.filter((c) => c.id !== FALLBACK).sort((a, b) => b.total - a.total)[0];
  if (!top.total) return null;
  return {
    id: "category",
    title: `הקטגוריה הגדולה: ${top.name}`,
    text: `${hoursText(top.total)}, ${share(top.total, total)} מהשעות. הסיבות הגדולות בה: ${reasonsText(top.items.slice(0, 3).map((i) => ({ name: i.name, value: i.hours })))}.`,
  };
}

/** Events that hit many people at once: [{ reason, date, value, people, key }], biggest first. */
const eventKey = (e) => `${e.date}|${e.reason}`;
function findWide(list, map) {
  const groups = new Map();
  for (const e of list) {
    if (!e.reason || map[e.reason] === "sick" || e.reason.startsWith("מחל")) continue; // Many sick people on one day are still personal cases.
    const key = eventKey(e);
    const g = groups.get(key) || { key, reason: e.reason, date: e.date, value: 0, people: new Set() };
    g.value += Number(e.hours || 0);
    g.people.add(e.name);
    groups.set(key, g);
  }
  return [...groups.values()].filter((g) => g.people.size >= WIDE_PEOPLE).sort((a, b) => b.value - a.value);
}

function wideEvents(wide, total) {
  if (!wide.length) return null;
  const hours = wide.reduce((s, g) => s + g.value, 0);
  const top = wide[0];
  return {
    id: "wide",
    title: `${share(hours, total)} מהשעות אבדו בביטולים רוחביים`,
    text: `כלומר אותה סיבה, באותו יום, אצל ${WIDE_PEOPLE} אנשים ומעלה. הגדול שבהם: "${top.reason}" ב${dayText(top.date)}, ${top.people.size} אנשים ו-${hoursText(top.value)}. השאר (${share(total - hours, total)}) הם מקרים נקודתיים.`,
  };
}

function heavyDays(list, total) {
  const days = groupHours(list, (e) => e.date);
  const peak = days[0];
  const cause = known(byReason(list.filter((e) => e.date === peak.name)))[0];
  const because = cause ? `, בעיקר בגלל "${cause.name}" (${fmt(cause.value)})` : "";
  if (days.length < 15) {
    return days.length < 3 ? null : { id: "days", title: `היום הכבד ביותר: ${dayText(peak.name)}`, text: `${hoursText(peak.value)}, ${share(peak.value, total)} מהשעות${because}.` };
  }
  const top = days.slice(0, 5).reduce((s, d) => s + d.value, 0);
  return {
    id: "days",
    title: `5 ימים בלבד: ${share(top, total)} מהשעות`,
    text: `מתוך ${days.length} ימים שנרשמו בהם ביטולים. הכבד ביותר היה ${dayText(peak.name)}, עם ${hoursText(peak.value)}${because}.`,
  };
}

/** Without the wide events: a few of them landing on the same weekday would look like a weekly pattern. */
function weekdays(list, wide) {
  const events = new Set(wide.map((g) => g.key));
  const usual = list.filter((e) => !events.has(eventKey(e)));
  const days = DAY_NAMES.map((name, i) => {
    const own = usual.filter((e) => weekdayIndex(e.date) === i);
    const count = new Set(own.map((e) => e.date)).size;
    return { name, count, average: count ? sumHours(own) / count : 0 };
  }).filter((d) => d.count >= 5).sort((a, b) => b.average - a.average);
  const high = days[0];
  const low = days.at(-1);
  if (days.length < 3 || high.average < low.average * 1.3) return null;
  return {
    id: "weekday",
    title: `בשגרה, יום ${high.name} הוא היום הכבד בשבוע`,
    text: `בממוצע ${fmt(Math.round(high.average))} שעות ביום ${high.name}, לעומת ${fmt(Math.round(low.average))} ביום ${low.name}. החישוב לא כולל את הביטולים הרוחביים.`,
  };
}

function heavyMonth(list, months, total) {
  if (months.length < 2) return null;
  const rows = months.map((m) => ({ ...m, own: list.filter((e) => monthKey(e.date) === m.id) })).map((m) => ({ ...m, value: sumHours(m.own) }));
  const top = rows.sort((a, b) => b.value - a.value)[0];
  return {
    id: "month",
    title: `החודש הכבד ביותר: ${top.label}`,
    text: `${hoursText(top.value)}, ${share(top.value, total)} מכל השעות. מה שהוביל אותו: ${reasonsText(known(byReason(top.own)).slice(0, 3))}.`,
  };
}

/** One month against the one before it, with the reasons that moved the most in the same direction. */
function change(all, from, to) {
  const a = all.filter((e) => monthKey(e.date) === from.id);
  const b = all.filter((e) => monthKey(e.date) === to.id);
  const before = sumHours(a);
  const diff = sumHours(b) - before;
  if (before < MIN_HOURS || Math.abs(diff) < before * 0.1) return null;
  const old = new Map(byReason(a).map((r) => [r.name, r.value]));
  const now = new Map(byReason(b).map((r) => [r.name, r.value]));
  const moved = [...new Set([...old.keys(), ...now.keys()])]
    .map((name) => ({ name, value: ((now.get(name) || 0) - (old.get(name) || 0)) * Math.sign(diff) }))
    .filter((r) => r.value > 0).sort((x, y) => y.value - x.value).slice(0, 2);
  const up = diff > 0;
  return {
    id: "change",
    down: !up,
    title: `${up ? "עלייה" : "ירידה"} של ${share(Math.abs(diff), before)} מ${from.label} ל${to.label}`,
    text: `מ-${fmt(before)} ל-${hoursText(before + diff)}. השינוי הגדול ביותר: ${joined(moved.map((r) => `"${r.name}" (${fmt(r.value)} שעות ${up ? "יותר" : "פחות"})`))}.`,
  };
}

/** A reason that takes a clearly bigger part of this month than of the other months. */
function unusualReason(all, list, total) {
  const ids = new Set(list);
  const rest = all.filter((e) => !ids.has(e));
  const restTotal = sumHours(rest);
  if (!restTotal) return null;
  const elsewhere = new Map(byReason(rest).map((r) => [r.name, r.value / restTotal]));
  // Only a reason that also appears in other months: a one-time event is always "unusual".
  const found = known(byReason(list))
    .map((r) => ({ ...r, now: r.value / total, usual: elsewhere.get(r.name) || 0 }))
    .filter((r) => r.usual > 0.01 && r.now >= 0.08 && r.now >= r.usual * 1.5)
    .sort((a, b) => (b.now - b.usual) - (a.now - a.usual))[0];
  if (!found) return null;
  return {
    id: "unusual",
    title: `חריג בחודש הזה: "${found.name}"`,
    text: `${pct(found.value, total)} מהשעות (${fmt(found.value)}), לעומת ${pct(found.usual, 1)} בשאר החודשים.`,
  };
}

/** Numbered classes only: a study group is not one class. */
function classes(list, total) {
  const all = known(byClass(list.filter((e) => e.grade && /\d/.test(e.parallel))));
  const top = all[0];
  if (all.length < 5) return null;
  const average = all.reduce((s, c) => s + c.value, 0) / all.length;
  if (top.value < average * 1.3) return null;
  const [grade] = groupHours(list.filter((e) => e.grade), (e) => e.grade);
  return {
    id: "class",
    title: `הכיתה שנפגעה הכי הרבה: ${top.name}`,
    text: `${hoursText(top.value)}, לעומת ממוצע של ${fmt(Math.round(average))} לכיתה. השכבה עם הכי הרבה שעות היא ${grade.name} (${fmt(grade.value)}, ${share(grade.value, total)}).`,
  };
}

function covered(list, total) {
  const filled = filledHours(list);
  return {
    id: "filled",
    title: filled ? `${share(filled, total) === "0%" ? "פחות מ-1%" : share(filled, total)} מהשעות כוסו במילוי מקום` : "לא נרשם מילוי מקום",
    text: filled ? `${hoursText(filled)} מתוך ${fmt(total)}. ב-${fmt(total - filled)} הנותרות לא נרשם מי שהחליף.` : `באף אחת מ-${fmt(total)} השעות לא נרשם מי שהחליף.`,
  };
}

/** `month` is "YYYY-MM", or "" for everything. Returns { note, items: [{ id, title, text, down? }] }. */
export function findInsights(entries, { month = "", reasonCategories = {}, today = new Date() } = {}) {
  const all = entries.filter((e) => e.date);
  const list = month ? all.filter((e) => monthKey(e.date) === month) : all;
  const total = sumHours(list);
  if (total < MIN_HOURS) return { note: "", items: [] };
  const months = monthPresets(all).slice(1);
  const running = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`;
  const done = months.filter((m) => m.id < running); // A month that is not over yet cannot be compared fairly.

  let pair = done.slice(-2);
  if (month) {
    const i = done.findIndex((m) => m.id === month);
    pair = i > 0 ? [done[i - 1], done[i]] : [];
  }
  const wide = findWide(list, reasonCategories);
  const items = [
    mainReasons(list, total),
    wideEvents(wide, total),
    mainCategory(list, total, reasonCategories),
    month ? null : heavyMonth(list, months, total),
    pair.length === 2 ? change(all, pair[0], pair[1]) : null,
    month ? unusualReason(all, list, total) : null,
    heavyDays(list, total),
    month ? null : weekdays(list, wide),
    classes(list, total),
    covered(list, total),
  ].filter(Boolean);
  const label = months.find((m) => m.id === running)?.label;
  const note = label && (!month || month === running) ? `${label} עוד לא הסתיים, ולכן הוא לא מושווה לחודשים אחרים.` : "";
  return { note, items };
}
