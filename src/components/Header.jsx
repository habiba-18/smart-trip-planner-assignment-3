import { currency } from '../utils/helpers.js';

export default function Header({ trip, total, count, budget, currencyCode, onBudget, onAdd, onTheme, onCurrency, theme }) {
  return <>
    <div className="top"><div><p className="muted">SMART TRIP PLANNER</p><h1>{trip.name}</h1><p className="muted">Plan together. Keep every day in balance.</p></div><button className="btn primary" onClick={onAdd}>＋ Add activity</button></div>
    <div className="stats">
      <div className="panel"><b>Trip spend</b><p>{currency(total, currencyCode)} / {currency(budget, currencyCode)}</p><label>Budget (L.E.) <input aria-label="Trip budget in Egyptian pounds" className="field" type="number" min="0" value={budget} onChange={e=>onBudget(+e.target.value)}/></label></div>
      <div className="panel"><b>Activities</b><p>{count} planned</p></div>
      <div className="panel"><label>Display currency <select className="field" value={currencyCode} onChange={e=>onCurrency(e.target.value)}><option>L.E.</option><option>USD</option><option>EUR</option></select></label><p><button className="btn" onClick={onTheme}>Theme: {theme}</button></p></div>
    </div>
  </>;
}
