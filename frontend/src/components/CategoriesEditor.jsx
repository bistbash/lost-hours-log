import React, { useState } from "react";
import { Plus, X } from "lucide-react";
import { searchKey } from "../lib/stats.js";
import { FALLBACK } from "../lib/categories.js";

/** Settings panel: puts each subject (or reason) in one category. `map` is { [item]: category id }. */
export default function CategoriesEditor({ set, items, map, query, onChange }) {
  const [selectedId, setSelectedId] = useState(set.categories[0].id);
  const [undo, setUndo] = useState(null); // { map, text } of the last "assign all"
  const selected = set.categories.find((c) => c.id === selectedId);

  const key = searchKey(query);
  const matches = (it) => !key || searchKey(it).includes(key);
  const isSorted = (it) => set.categories.some((c) => c.id === map[it]);
  const members = items.filter((it) => map[it] === selectedId && matches(it));
  const unsorted = items.filter((it) => !isSorted(it) && matches(it));

  const save = (next) => { setUndo(null); onChange(next); };
  const assign = (it) => save({ ...map, [it]: selectedId });
  const remove = (it) => {
    const { [it]: _, ...rest } = map;
    save(rest);
  };
  const assignAll = () => {
    onChange({ ...map, ...Object.fromEntries(unsorted.map((it) => [it, selectedId])) });
    setUndo({ map, text: `${unsorted.length} ${set.many} שויכו ל${selected.name}.` });
  };

  return (
    <>
      <div className="thc-team-pills" role="group" aria-label="קטגוריות">
        {set.categories.map((c) => (
          <button
            key={c.id}
            type="button"
            className={`thc-team-pill ${selectedId === c.id ? "is-active" : ""}`}
            aria-pressed={selectedId === c.id}
            onClick={() => setSelectedId(c.id)}
          >
            {c.name} <span>{items.filter((it) => map[it] === c.id).length}</span>
          </button>
        ))}
      </div>

      <div className="thc-team-body">
        <h4 className="thc-team-section">בקטגוריה "{selected.name}" <span>{members.length}</span></h4>
        <div className="thc-setlist">
          {members.length === 0 && <p className="thc-setlist-empty">{key ? "לא נמצאו תוצאות בקטגוריה" : "הקטגוריה ריקה. לחצו על פריט ברשימה למטה כדי לשייך."}</p>}
          {members.map((it) => (
            <div key={it} className="thc-setlist-item">
              <span className="thc-setlist-text">{it}</span>
              <span className="thc-setlist-actions">
                <button type="button" className="is-delete" onClick={() => remove(it)} aria-label={`הסרת ${it} מהקטגוריה`} title="הסרה מהקטגוריה"><X size={15} /></button>
              </span>
            </div>
          ))}
        </div>

        <div className="thc-cat-unsorted">
          <h4 className="thc-team-section">עדיין לא שויכו <span>{unsorted.length}</span></h4>
          {unsorted.length > 0 && <span className="thc-muted">בינתיים נספרים ב"{set.categories.find((c) => c.id === FALLBACK).name}"</span>}
          {unsorted.length > 1 && (
            <button type="button" className="thc-ghost-btn" onClick={assignAll}>
              <Plus size={15} /> שיוך כל ה-{unsorted.length} ל{selected.name}
            </button>
          )}
        </div>
        {undo && (
          <p className="thc-setlist-note is-done" role="status">
            {undo.text} <button type="button" className="thc-link" onClick={() => save(undo.map)}>ביטול</button>
          </p>
        )}
        <div className="thc-setlist">
          {unsorted.length === 0 && <p className="thc-setlist-empty">{key ? "לא נמצאו תוצאות" : "הכל משויך"}</p>}
          {unsorted.map((it) => (
            <button key={it} type="button" className="thc-team-member" onClick={() => assign(it)} title={`שיוך ל${selected.name}`}>
              <span className="thc-setlist-text">{it}</span>
              <Plus size={15} aria-hidden="true" />
            </button>
          ))}
        </div>
      </div>
    </>
  );
}
