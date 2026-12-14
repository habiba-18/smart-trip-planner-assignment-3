export default function Toolbar({
  query,
  setQuery,
  tags,
  setTags,
  allTags,
  onAddDay,
  onUndo,
  onRedo,
  onSeed,
  onAudit,
  onExportProfiler,
}) {
  return (
    <div className="toolbar my-5 flex flex-wrap items-center gap-[10px] p-[13px] max-[460px]:items-stretch">
      <input
        className="field"
        placeholder="Search activities…"
        aria-label="Search activities"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <select
        className="field"
        aria-label="Filter category"
        value={tags[0] || ""}
        onChange={(e) => setTags(e.target.value ? [e.target.value] : [])}
      >
        <option value="">All categories</option>
        {allTags.map((t) => (
          <option key={t}>{t}</option>
        ))}
      </select>
      <button className="btn" onClick={onAddDay}>
        ＋ Day
      </button>
      <button className="btn" onClick={onUndo}>
        Undo
      </button>
      <button className="btn" onClick={onRedo}>
        Redo
      </button>
      <button className="btn" onClick={onSeed}>
        Load 550 sample activities
      </button>
      {import.meta.env.DEV && (
        <>
          <button className="btn" onClick={onAudit}>
            Run axe audit
          </button>
          <button className="btn" onClick={onExportProfiler}>
            Download Profiler data
          </button>
        </>
      )}
    </div>
  );
}
