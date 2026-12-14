import { memo, useCallback, useMemo, useState } from "react";
import ActivityCard from "./ActivityCard.jsx";
import InlineEditor from "./InlineEditor.jsx";
import { currency, minutes, totals, matches } from "../utils/helpers.js";
function DayColumn({
  day,
  activities,
  query,
  tags,
  currencyCode,
  onRename,
  onArchive,
  onDrop,
  onDropOnCard,
  onEdit,
  onDelete,
  onMove,
}) {
  const [over, setOver] = useState(false),
    [scroll, setScroll] = useState(0);
  const visible = useMemo(
    () =>
      [...activities]
        .sort((a, b) => (a.order || 0) - (b.order || 0))
        .filter((a) => matches(a, query, tags)),
    [activities, query, tags],
  );
  const sum = useMemo(() => totals(activities), [activities]);
  const virtual = activities.length > 30,
    start = virtual ? Math.max(0, Math.floor(scroll / 145) - 2) : 0,
    end = virtual ? Math.min(visible.length, start + 10) : visible.length;
  const startDrag = useCallback(
      (e, x) => e.dataTransfer.setData("text/plain", x.id),
      [],
    ),
    dropCard = useCallback(
      (e, target) => {
        setOver(false);
        onDropOnCard(e, target, day.id);
      },
      [day.id, onDropOnCard],
    );
  return (
    <section
      className={`day ${sum.minutes > 720 ? "over" : ""} ${over ? "drop" : ""}`}
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setOver(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        onDrop(e, day.id);
      }}
      aria-label={`${day.title} itinerary`}
    >
      <div className="row">
        <InlineEditor value={day.title} onSave={(v) => onRename(day.id, v)} />
        <button
          className="btn"
          onClick={() => onArchive(day.id)}
          aria-label={`Archive ${day.title}`}
        >
          Archive
        </button>
      </div>
      <p className="muted">
        {minutes(sum.minutes)} · {currency(sum.cost, currencyCode)}
      </p>
      {sum.minutes > 720 && <p role="status">⚠ Overpacked Day</p>}
      <div
        className={`cards ${virtual ? "virtual-cards" : ""}`}
        onScroll={(e) => setScroll(e.currentTarget.scrollTop)}
      >
        {virtual && <div aria-hidden="true" style={{ height: start * 145 }} />}
        {visible.slice(start, end).map((a, i) => (
          <ActivityCard
            key={a.id}
            activity={a}
            onEdit={onEdit}
            onDelete={onDelete}
            onMove={onMove}
            onDragStart={startDrag}
            onDropOnCard={dropCard}
            index={start + i}
            total={visible.length}
          />
        ))}
        {virtual && (
          <div
            aria-hidden="true"
            style={{ height: Math.max(0, (visible.length - end) * 145) }}
          />
        )}
        {visible.length === 0 && (
          <p className="muted">
            {activities.length
              ? "No matches here."
              : "Drop activities here or add one."}
          </p>
        )}
      </div>
    </section>
  );
}
export default memo(DayColumn);
