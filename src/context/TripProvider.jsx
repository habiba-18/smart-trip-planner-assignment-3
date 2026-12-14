import { createContext, useContext, useEffect, useReducer } from "react";
import { initial, reducer, seed } from "./tripReducer.js";
const C = createContext(null);
export function TripProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, initial);
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("smart-trip") || "null");
      const queue = JSON.parse(
        localStorage.getItem("smart-trip-queue") || "[]",
      );
      dispatch({
        type: "HYDRATE",
        payload: { present: saved?.present || saved || seed, queue },
      });
    } catch {
      dispatch({ type: "HYDRATE", payload: { present: seed, queue: [] } });
    }
  }, []);
  useEffect(() => {
    if (!state.hydrated) return;
    localStorage.setItem(
      "smart-trip",
      JSON.stringify({ present: state.present }),
    );
    localStorage.setItem("smart-trip-queue", JSON.stringify(state.queue));
  }, [state.present, state.queue, state.hydrated]);
  return <C.Provider value={{ state, dispatch }}>{children}</C.Provider>;
}
export const useTrip = () => useContext(C);
