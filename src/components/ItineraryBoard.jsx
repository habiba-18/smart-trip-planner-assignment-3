import DayColumn from "./DayColumn.jsx";

export default function ItineraryBoard({ days, activitiesByDay, ...props }) {
  return (
    <div className="days grid grid-cols-[repeat(auto-fit,minmax(min(100%,285px),1fr))] items-start gap-4">
      {days.map((day) => (
        <DayColumn
          key={day.id}
          day={day}
          activities={activitiesByDay[day.id] || []}
          {...props}
        />
      ))}
    </div>
  );
}
