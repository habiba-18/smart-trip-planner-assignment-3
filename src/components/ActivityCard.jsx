import { memo } from "react";

function ActivityCard({
  activity,
  onEdit,
  onDelete,
  onDragStart,
  onDropOnCard,
  onMove,
  index,
  total,
}) {
  return (
    <article className="card">
      <div className="row">
        <button
          className="card-title"
          draggable
          onDragStart={(e) => onDragStart(e, activity)}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onDropOnCard(e, activity);
          }}
          onClick={() => onEdit(activity)}
        >
          {activity.title}
        </button>
        <button
          className="btn danger"
          aria-label={`Delete ${activity.title}`}
          onClick={() => onDelete(activity)}
        >
          ×
        </button>
      </div>
      {activity.notes && <p>{activity.notes}</p>}
      <p className="muted">
        {activity.duration} min · {activity.cost}
      </p>
      <div className="row">
        <span className="tag">{activity.tags.join(", ")}</span>
        <div className="actions">
          <button
            className="btn move-btn"
            aria-label={`Move ${activity.title} up`}
            onClick={() => onMove(activity, -1)}
          >
            ↑
          </button>
          <button
            className="btn move-btn"
            aria-label={`Move ${activity.title} down`}
            onClick={() => onMove(activity, 1)}
          >
            ↓
          </button>
          <button className="btn" onClick={() => onEdit(activity)}>
            Details / Edit
          </button>
        </div>
      </div>
      <span className="sr-only">
        Position {index + 1} of {total}. Use the arrow buttons to reorder.
      </span>
    </article>
  );
}
export default memo(ActivityCard);
