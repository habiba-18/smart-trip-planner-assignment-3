import { useState } from "react";
export default function InlineEditor({ value, onSave }) {
  const [edit, setEdit] = useState(false),
    [text, setText] = useState(value);
  return edit ? (
    <input
      aria-label="Edit day name"
      className="field"
      value={text}
      onChange={(e) => setText(e.target.value)}
      onBlur={() => {
        onSave(text);
        setEdit(false);
      }}
      onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
    />
  ) : (
    <button
      className="btn"
      onClick={() => setEdit(true)}
      aria-label={`Rename ${value}`}
    >
      {value} ✎
    </button>
  );
}
