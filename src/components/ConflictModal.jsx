import useFocusTrap from "../utils/useFocusTrap.js";
export default function ConflictModal({
  local,
  server,
  onKeep,
  onUseServer,
  onClose,
}) {
  const ref = useFocusTrap(onClose),
    fields = ["title", "cost", "duration", "dayId", "notes"];
  return (
    <div className="modalback">
      <section
        ref={ref}
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="conflict-title"
      >
        <h2 id="conflict-title">Version conflict</h2>
        <p>Compare your draft with the server version.</p>
        <div className="conflict-grid">
          <b>Field</b>
          <b>Your version</b>
          <b>Server version</b>
          {fields.map((key) => (
            <div className="conflict-row" key={key}>
              <strong>{key}</strong>
              <span
                className={local?.[key] !== server?.[key] ? "different" : ""}
              >
                {String(local?.[key] ?? "—")}
              </span>
              <span
                className={local?.[key] !== server?.[key] ? "different" : ""}
              >
                {String(server?.[key] ?? "—")}
              </span>
            </div>
          ))}
        </div>
        <div className="actions">
          <button className="btn" onClick={onClose}>
            Later
          </button>
          <button className="btn" onClick={onUseServer}>
            Use Server Version
          </button>
          <button className="btn primary" onClick={onKeep}>
            Keep My Version
          </button>
        </div>
      </section>
    </div>
  );
}
