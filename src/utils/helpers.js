export const uid = () => crypto.randomUUID();
export const now = () => new Date().toISOString();
export const minutes = (value) => `${Math.floor(value / 60)}h ${value % 60}m`;
const egpPerUnit = { EGP: 1, USD: 50, EUR: 54 };
export const currency = (value, code) => {
  const currencyCode = code === "L.E." ? "EGP" : code;
  const amount = Number(value || 0) / egpPerUnit[currencyCode];
  return new Intl.NumberFormat("en", {
    style: "currency",
    currency: currencyCode,
  }).format(amount);
};
export const matches = (activity, query, tags) =>
  (!query ||
    `${activity.title} ${activity.notes || ""}`
      .toLowerCase()
      .includes(query.toLowerCase())) &&
  (!tags.length || tags.some((tag) => activity.tags.includes(tag)));
export const totals = (cards) =>
  cards.reduce(
    (sum, activity) => ({
      minutes: sum.minutes + Number(activity.duration || 0),
      cost: sum.cost + Number(activity.cost || 0),
    }),
    { minutes: 0, cost: 0 },
  );
