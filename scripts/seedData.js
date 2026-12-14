import { uid, now } from "../src/utils/helpers.js";
const tags = ["Food", "Transit", "Sightseeing", "Hotel"];
const activities = Array.from({ length: 550 }, (_, i) => ({
  id: uid(),
  dayId: null,
  title: `${["Visit", "Explore", "Try", "Book"][i % 4]} ${["museum", "market", "cafe", "garden", "walk"][i % 5]} ${i + 1}`,
  notes: `Sample trip activity ${i + 1}`,
  duration: 30 + (i % 8) * 15,
  cost: 100 + (i % 20) * 35,
  tags: [tags[i % tags.length]],
  version: 1,
  lastModifiedAt: now(),
}));
console.log(JSON.stringify(activities));
