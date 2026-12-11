import DayColumn from './DayColumn.jsx';

export default function ItineraryBoard({ days, activitiesByDay, ...props }) {
  return <div className="days">{days.map(day => <DayColumn key={day.id} day={day} activities={activitiesByDay[day.id] || []} {...props} />)}</div>;
}
