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
// Updates or removes one trip, day, or activity in the saved trip data.
function changeEntity(tripData, mutation, updatedEntity) {
  if (mutation.kind === "trip") {
    return { ...tripData, trip: updatedEntity };
  }

  const collectionName = mutation.kind === "day" ? "days" : "activities";
  const remainingItems = tripData[collectionName].filter(
    (item) => item.id !== mutation.entity.id,
  );

  if (updatedEntity && !updatedEntity.deleted) {
    remainingItems.push(updatedEntity);
  }

  return { ...tripData, [collectionName]: remainingItems };
}
// Keeps the trip data, undo history, and server sync queue in one place.
export function reducer(state, action) {
  switch (action.type) {
    case "HYDRATE":
      return {
        ...state,
        present: action.payload.present || seed,
        queue: action.payload.queue || [],
        hydrated: true,
      };
    case "MUTATE":
      return {
        ...state,
        past: [...state.past, state.present].slice(-50),
        future: [],
        present: { ...state.present, ...action.patch },
        queue: action.item
          ? [
              ...state.queue.filter((item) => item.id !== action.item.id),
              action.item,
            ]
          : state.queue,
      };
    case "UNDO":
      return state.past.length
        ? {
            ...state,
            present: state.past.at(-1),
            past: state.past.slice(0, -1),
            future: [state.present, ...state.future],
          }
        : state;
    case "REDO":
      return state.future.length
        ? {
            ...state,
            present: state.future[0],
            past: [...state.past, state.present],
            future: state.future.slice(1),
          }
        : state;
    case "ACK": {
      const mutation = state.queue.find((item) => item.id === action.id);
      if (!mutation) return state;

      let tripData = state.present;
      if (mutation.kind === "trip") {
        if (tripData.trip.version === mutation.entity.version) {
          tripData = {
            ...tripData,
            trip: { ...tripData.trip, version: action.version },
          };
        }
      } else {
        const collectionName = mutation.kind === "day" ? "days" : "activities";
        const sentVersion = action.entity?.version || mutation.entity.version;
        tripData = {
          ...tripData,
          [collectionName]: tripData[collectionName].map((item) =>
            item.id === mutation.entity.id && item.version === sentVersion
              ? { ...item, version: action.version }
              : item,
          ),
        };
      }
      return {
        ...state,
        present: tripData,
        queue: state.queue.filter((item) => item.id !== action.id),
      };
    }
    case "SYNCED":
      return {
        ...state,
        queue: state.queue.filter((item) => item.id !== action.id),
      };
    case "ROLLBACK": {
      const mutation = state.queue.find((item) => item.id === action.id);
      if (!mutation) return state;

      const collectionName = mutation.kind === "day" ? "days" : "activities";
      const currentEntity =
        mutation.kind === "trip"
          ? state.present.trip
          : state.present[collectionName].find(
              (item) => item.id === mutation.entity.id,
            );
      if (
        mutation.kind !== "trip" &&
        currentEntity &&
        currentEntity.version !== mutation.entity.version
      ) {
        return {
          ...state,
          queue: state.queue.filter((item) => item.id !== mutation.id),
        };
      }

      return {
        ...state,
        present: changeEntity(state.present, mutation, mutation.previous),
        queue: state.queue.filter((item) => item.id !== mutation.id),
      };
    }
    case "RESOLVE_SERVER": {
      const mutation = state.queue.find((item) => item.id === action.id);
      if (!mutation) return state;

      return {
        ...state,
        present: changeEntity(state.present, mutation, action.entity),
        queue: state.queue.filter((item) => item.id !== action.id),
      };
    }
    default:
      return state;
  }
}
