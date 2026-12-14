export const load = async () =>
  JSON.parse(localStorage.getItem("smart-trip") || "null");
export const save = async (value) =>
  localStorage.setItem("smart-trip", JSON.stringify(value));
