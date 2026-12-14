import { currency } from "../utils/helpers.js";

export default function Header({
  trip,
  total,
  count,
  budget,
  currencyCode,
  onBudget,
  onAdd,
  onTheme,
  onCurrency,
  theme,
}) {
  return (
    <>
      <div className="top mb-[25px] flex items-center justify-between gap-6 max-[760px]:items-start max-[460px]:flex-col">
        <div>
          <p className="muted">SMART TRIP PLANNER</p>
          <h1>{trip.name}</h1>
          <p className="muted">Plan together. Keep every day in balance.</p>
        </div>
        <button className="btn primary max-[460px]:w-full" onClick={onAdd}>
          ＋ Add activity
        </button>
      </div>
      <div className="stats grid grid-cols-[minmax(280px,1.5fr)_minmax(150px,0.72fr)_minmax(230px,1.1fr)] gap-[14px] max-[760px]:grid-cols-2 max-[460px]:grid-cols-1">
        <div className="panel max-[760px]:col-span-2 max-[460px]:col-span-1">
          <b>Trip spend</b>
          <p>
            {currency(total, currencyCode)} / {currency(budget, currencyCode)}
          </p>
          <label>
            Budget (L.E.){" "}
            <input
              aria-label="Trip budget in Egyptian pounds"
              className="field"
              type="number"
              min="0"
              value={budget}
              onChange={(e) => onBudget(+e.target.value)}
            />
          </label>
        </div>
        <div className="panel">
          <b>Activities</b>
          <p>{count} planned</p>
        </div>
        <div className="panel">
          <label>
            Display currency{" "}
            <select
              className="field"
              value={currencyCode}
              onChange={(e) => onCurrency(e.target.value)}
            >
              <option>L.E.</option>
              <option>USD</option>
              <option>EUR</option>
            </select>
          </label>
          <p>
            <button className="btn" onClick={onTheme}>
              Theme: {theme}
            </button>
          </p>
        </div>
      </div>
    </>
  );
}
