import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Info, X } from "lucide-react";

/** What changed in each update, newest first. Written from the commits on GitHub. Add new updates at the top. */
export const PATCH_NOTES = [
  {
    date: "24/12/2026",
    items: [
      "תובנות בסיכום השנתי: המערכת מסיקה מהרשומות ממה נבעו השעות שאבדו, מה חריג ומה השתנה, לכל השנה או לחודש אחד.",
      "בסיכום השנתי: סיכום השעות לפי קטגוריות, של מקצועות ושל סיבות ביטול. כל חודש בשורה, כל קטגוריה בעמודה, מורים ומדריכים יחד. לחיצה על שם קטגוריה מציגה ממה היא מורכבת.",
      "בסיכום לפי קטגוריות: כפתור לכל חודש, כדי לראות את הסיכום של חודש אחד.",
      "בהגדרות: שיוך מקצועות וסיבות ביטול לקטגוריות.",
    ],
  },
  {
    date: "22/12/2026",
    items: ["מצב לילה: כפתור הירח בכותרת מעביר את המערכת לצבעים כהים, וכפתור השמש מחזיר. הבחירה נשמרת בדפדפן."],
  },
  {
    date: "21/12/2026",
    items: ["עריכת שם של סיבת ביטול בהגדרות, בעיפרון שליד הסיבה. השם מתעדכן גם בכל הרשומות הקיימות, של מורים ושל מדריכים."],
  },
  {
    date: "20/12/2026",
    items: [
      "בלשונית \"צוותים\": סינון לפי שכבה ליד שם הצוות, כדי לראות את הניתוח של מקצוע בשכבה אחת.",
      "נעילת סיבת הביטול בהזנת מורים ומדריכים: לוחצים על המנעול ליד הסיבה, והיא נשארת גם לרשומה הבאה. לחיצה נוספת משחררת.",
    ],
  },
  {
    date: "17/12/2026",
    items: [
      "כפתור \"מה חדש במערכת\" בכותרת, עם כל העדכונים.",
      "ניסוח מדויק יותר: במקום \"היעדרות\" כתוב \"שעות שאבדו\", כי שיעור יכול להתבטל גם מסיבה מערכתית ולא רק כשאיש הצוות נעדר.",
    ],
  },
  {
    date: "16/12/2026",
    items: ["סינון לפי חודש בכרטיס \"סיבות מובילות\" במסך הראשי, כדי לראות אילו סיבות הובילו בחודש מסוים."],
  },
  {
    date: "02/12/2026",
    items: [
      "העברת איש צוות בין מדריכים למורים (למשל מדריכה שהפכה למורה), עם כל הרשומות שלו. הכפתור נמצא בכרטיס האישי בלשונית \"לפי איש צוות\".",
      "אזהרת הכפילות מופיעה רק כשזו בדיוק אותה רשומה: אותו שיעור, באותה שכבה ובאותה כיתה.",
      "ה-X בחיפוש בלשונית \"לפי איש צוות\" ממורכז.",
    ],
  },
  {
    date: "26/11/2026",
    items: ["בסיכום השנתי: לדירוג \"מי נרתם למילוי מקום\" יש סינון משלו לפי תפקיד ולפי תאריכים."],
  },
  {
    date: "25/11/2026",
    items: [
      "עריכת רשומות בלי גלילה הצידה.",
      "כפתור הניקוי בשדות החיפוש ממורכז.",
    ],
  },
  {
    date: "24/11/2026",
    items: [
      "אנימציית לוגו בפתיחת המערכת.",
      "אפשר לסמן ברשומה מי מילא מקום.",
      "מי ממלא מקום הכי הרבה: מוצג בכרטיס האישי, בסיכום השנתי ובגיליון נפרד בקובץ האקסל.",
      "גופנים קטנים וקריאים יותר בגרפים.",
    ],
  },
  {
    date: "10/11/2026",
    items: [
      "גיבוי לאקסל: בוחרים אם לכלול את כל הרשומות, חודש אחד או טווח תאריכים.",
      "\"היום עם הכי הרבה ביטולים\": אפשר לבחור כמה סיבות יחד ולחבר את השעות שלהן.",
    ],
  },
  {
    date: "09/11/2026",
    items: ["לשונית הצוותים: תפריט צד של הצוותים והשוואה בין צוותים זה לצד זה."],
  },
  {
    date: "05/11/2026",
    items: [
      "הגדרות: תפריט צד שמציג רשימה אחת בכל פעם, עם חיפוש משותף.",
      "גרירה לשינוי הסדר ברשימות, ושינוי שם של איש צוות בכל המערכת בבת אחת.",
      "גרף \"היום עם הכי הרבה ביטולים\".",
      "צוותים והשוואה בין צוותים. מי ששויך לצוות יוצא מהרשימה הכללית.",
    ],
  },
  {
    date: "04/11/2026",
    items: ["כפתור \"גיבוי ודוח לאקסל\" שמפיק קובץ אקסל מעוצב עם דוח."],
  },
  {
    date: "03/11/2026",
    items: [
      "גרסה משודרגת: עיצוב חדש, דוחות מפורטים יותר ומבט לפי איש צוות.",
      "שמירה בטוחה גם כשכמה אנשים עובדים במערכת באותו זמן.",
      "שדות החיפוש: הטקסט לא מתנגש באייקון.",
    ],
  },
  {
    date: "17-19/08/2026",
    items: ["השקה ראשונה: המערכת עלתה לשרת, כולל תיקונים ראשונים."],
  },
];

const SEEN_KEY = "thc-patchnotes-seen";
const latest = PATCH_NOTES[0].date;

/** The "i" button in the header and the window with the update notes. A dot marks updates not yet seen. */
export default function PatchNotes() {
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState(() => {
    try { return localStorage.getItem(SEEN_KEY); } catch { return latest; }
  });
  const dialogRef = useRef(null);
  const isNew = seen !== latest;

  const show = () => {
    setOpen(true);
    setSeen(latest);
    try { localStorage.setItem(SEEN_KEY, latest); } catch { /* private mode: the dot just comes back */ }
  };

  useEffect(() => {
    if (!open) return undefined;
    dialogRef.current?.focus();
    const onKey = (e) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <button type="button" className="thc-info-btn" onClick={show} aria-label="מה חדש במערכת" title="מה חדש במערכת">
        <Info size={18} />
        {isNew && <span className="thc-info-dot" aria-hidden="true" />}
      </button>
      {open && createPortal(
        <div className="thc-dialog-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setOpen(false); }}>
          <div className="thc-dialog thc-notes-dialog" role="dialog" aria-modal="true" aria-labelledby="notes-title" tabIndex={-1} ref={dialogRef}>
            <header className="thc-dialog-head">
              <h3 id="notes-title">מה חדש במערכת</h3>
              <button type="button" className="thc-dialog-close" onClick={() => setOpen(false)} aria-label="סגירה"><X size={18} /></button>
            </header>
            <p className="thc-dialog-sub">כל העדכונים, מהחדש לישן.</p>
            <ol className="thc-notes">
              {PATCH_NOTES.map((n, i) => (
                <li key={n.date}>
                  <h4>{n.date}{i === 0 && <span className="thc-notes-tag">עדכון אחרון</span>}</h4>
                  <ul>{n.items.map((t) => <li key={t}>{t}</li>)}</ul>
                </li>
              ))}
            </ol>
          </div>
        </div>,
        document.querySelector(".thc-root") || document.body, // Inside the root so the colours, fonts and right-to-left still apply.
      )}
    </>
  );
}
