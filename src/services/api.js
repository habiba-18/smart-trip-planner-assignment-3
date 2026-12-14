export async function saveMutation(item) {
  const res = await fetch("/api/mutations", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(item),
  });
  if (!res.ok) {
    const e = new Error("Sync failed");
    e.status = res.status;
    e.server = await res.json().catch(() => null);
    throw e;
  }
  return res.json();
}
