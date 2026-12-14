import { http, HttpResponse, delay } from "msw";
export const handlers = [
  http.post("/api/mutations", async ({ request }) => {
    await delay(350);
    const body = await request.json(),
      entity = body.entity || body;
    if (localStorage.getItem("trip-error") === "500")
      return HttpResponse.json(
        { message: "Server unavailable" },
        { status: 500 },
      );
    if (localStorage.getItem("trip-error") === "409")
      return HttpResponse.json(
        {
          server: {
            ...entity,
            version: (entity.version || 1) + 1,
            title: `Server: ${entity.title}`,
          },
        },
        { status: 409 },
      );
    return HttpResponse.json({ ok: true, version: (entity.version || 1) + 1 });
  }),
];
