import useFocusTrap from "../utils/useFocusTrap.js";
export default function ConfirmDialog({ title, onConfirm, onCancel }) {
  const ref = useFocusTrap(onCancel);
  return (
    <div className="modalback">
      <section
        ref={ref}
        className="modal"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
      >
        <h2 id="confirm-title">{title}</h2>
        <div className="actions">
          <button className="btn" onClick={onCancel}>
            Cancel
          </button>
          <button className="btn danger" onClick={onConfirm}>
            Delete
          </button>
        </div>
      </section>
    </div>
  );
}
