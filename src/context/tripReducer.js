import { uid, now } from "../utils/helpers.js";
export const seed = {
  trip: { name: "Cairo Weekend", budget: 12000 },
  days: [
    {
      id: uid(),
      title: "Day 1 · Arrival",
      archived: false,
      version: 1,
      lastModifiedAt: now(),
    },
    {
      id: uid(),
      title: "Day 2 · Explore",
      archived: false,
      version: 1,
      lastModifiedAt: now(),
    },
    {
      id: uid(),
      title: "Ideas",
      archived: false,
      version: 1,
      lastModifiedAt: now(),
    },
  ],
  activities: [
    {
      id: uid(),
      dayId: null,
      title: "Khan el-Khalili",
      notes: "Walk through the historic market",
      duration: 120,
      cost: 0,
      tags: ["Sightseeing"],
      order: 0,
      version: 1,
      lastModifiedAt: now(),
    },
    {
      id: uid(),
      dayId: null,
      title: "Lunch by the Nile",
      notes: "",
      duration: 90,
      cost: 650,
      tags: ["Food"],
      order: 1,
      version: 1,
      lastModifiedAt: now(),
    },
  ],
};
export const initial = {
  present: seed,
  past: [],
  future: [],
  queue: [],
  hydrated: false,
};
function changeEntity(present, item, value) {
  if (item.kind === "trip") return { ...present, trip: value };
  const key = item.kind === "day" ? "days" : "activities";
  const list = present[key].filter((x) => x.id !== item.entity.id);
  if (value && !value.deleted) list.push(value);
  return { ...present, [key]: list };
}
export function reducer(s, a) {
  switch (a.type) {
    case "HYDRATE":
      return {
        ...s,
        present: a.payload.present || seed,
        queue: a.payload.queue || [],
        hydrated: true,
      };
    case "MUTATE":
      return {
        ...s,
        past: [...s.past, s.present].slice(-50),
        future: [],
        present: { ...s.present, ...a.patch },
        queue: a.item
          ? [...s.queue.filter((x) => x.id !== a.item.id), a.item]
          : s.queue,
      };
    case "UNDO":
      return s.past.length
        ? {
            ...s,
            present: s.past.at(-1),
            past: s.past.slice(0, -1),
            future: [s.present, ...s.future],
          }
        : s;
    case "REDO":
      return s.future.length
        ? {
            ...s,
            present: s.future[0],
            past: [...s.past, s.present],
            future: s.future.slice(1),
          }
        : s;
    case "ACK": {
      const item = s.queue.find((x) => x.id === a.id);
      if (!item) return s;
      let present = s.present;
      if (item.kind === "trip") {
        if (present.trip.version === item.entity.version)
          present = {
            ...present,
            trip: { ...present.trip, version: a.version },
          };
      } else {
        const key = item.kind === "day" ? "days" : "activities";
        const sentVersion = a.entity?.version || item.entity.version;
        present = {
          ...present,
          [key]: present[key].map((x) =>
            x.id === item.entity.id && x.version === sentVersion
              ? { ...x, version: a.version }
              : x,
          ),
        };
      }
      return { ...s, present, queue: s.queue.filter((x) => x.id !== a.id) };
    }
    case "SYNCED":
      return { ...s, queue: s.queue.filter((x) => x.id !== a.id) };
    case "ROLLBACK": {
      const item = s.queue.find((x) => x.id === a.id);
      if (!item) return s;
      const key = item.kind === "day" ? "days" : "activities";
      const current =
        item.kind === "trip"
          ? s.present.trip
          : s.present[key].find((x) => x.id === item.entity.id);
      if (
        item.kind !== "trip" &&
        current &&
        current.version !== item.entity.version
      )
        return { ...s, queue: s.queue.filter((x) => x.id !== item.id) };
      return {
        ...s,
        present: changeEntity(s.present, item, item.previous),
        queue: s.queue.filter((x) => x.id !== item.id),
      };
    }
    case "RESOLVE_SERVER": {
      const item = s.queue.find((x) => x.id === a.id);
      if (!item) return s;
      return {
        ...s,
        present: changeEntity(s.present, item, a.entity),
        queue: s.queue.filter((x) => x.id !== a.id),
      };
    }
    default:
      return s;
  }
}
