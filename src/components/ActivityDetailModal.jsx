import { useState } from "react";
import useFocusTrap from "../utils/useFocusTrap.js";
const cats = ["Food", "Transit", "Sightseeing", "Hotel", "Other"];
export default function ActivityDetailModal({
  activity,
  onSave,
  onClose,
  days,
}) {
  const [form, setForm] = useState(
      activity || {
        title: "",
        notes: "",
        duration: 60,
        cost: 0,
        tags: ["Sightseeing"],
        dayId: days[0]?.id || null,
      },
    ),
    [error, setError] = useState("");
  const ref = useFocusTrap(onClose);
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));
  return (
    <div className="modalback">
      <form
        ref={ref}
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="activity-title"
        onSubmit={(e) => {
          e.preventDefault();
          if (!form.title.trim() || form.duration < 0 || form.cost < 0) {
            setError(
              "Enter a valid title and make sure duration and cost are zero or greater.",
            );
            return;
          }
          onSave(form);
        }}
      >
        <h2 id="activity-title">
          {activity ? "Edit activity" : "Add activity"}
        </h2>
        <input
          required
          className="field"
          aria-label="Title"
          placeholder="Activity title"
          value={form.title}
          onChange={(e) => set("title", e.target.value)}
        />
        <textarea
          className="field"
          aria-label="Notes"
          placeholder="Notes"
          value={form.notes}
          onChange={(e) => set("notes", e.target.value)}
        />
        <div className="row">
          <label>
            Minutes{" "}
            <input
              className="field"
              type="number"
              min="0"
              value={form.duration}
              onChange={(e) => set("duration", +e.target.value)}
            />
          </label>
          <label>
            Estimated cost (L.E.){" "}
            <input
              className="field"
              type="number"
              min="0"
              step=".01"
              value={form.cost}
              onChange={(e) => set("cost", +e.target.value)}
            />
          </label>
        </div>
        <label>
          Day{" "}
          <select
            className="field"
            value={form.dayId || ""}
            onChange={(e) => set("dayId", e.target.value || null)}
          >
            <option value="">Unscheduled</option>
            {days.map((d) => (
              <option key={d.id} value={d.id}>
                {d.title}
              </option>
            ))}
          </select>
        </label>
        <label>
          Category{" "}
          <select
            className="field"
            value={form.tags[0] || "Other"}
            onChange={(e) => set("tags", [e.target.value])}
          >
            {cats.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        {error && <p role="alert">{error}</p>}
        <div className="actions">
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button className="btn primary">Save activity</button>
        </div>
      </form>
    </div>
  );
}
