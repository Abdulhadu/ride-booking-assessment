import { readFile } from "node:fs/promises";
import { expect, test } from "vitest";
import { router } from "../src/routes/bookings.js";
import { api, bookRide, createRide, newUserId, tokenFor, useApi } from "./helpers.js";

type Schema = { required: string[]; properties: Record<string, unknown> };
type Docs = {
  paths: Record<string, Record<string, { responses: Record<string, unknown> }>>;
  components: { schemas: Record<"Booking" | "ListedBooking" | "BookingPage", Schema> };
};

const docs = JSON.parse(
  await readFile(new URL("../openapi.json", import.meta.url), "utf8"),
) as Docs;

useApi();

const fieldsOf = (schema: keyof Docs["components"]["schemas"]) =>
  Object.keys(docs.components.schemas[schema].properties).sort();

test("the API docs list exactly the routes that exist", () => {
  const documented = Object.entries(docs.paths).flatMap(([path, methods]) =>
    Object.keys(methods).map((method) => `${method} ${path}`),
  );
  const actual = router.stack.flatMap(({ route }) =>
    route
      ? route.stack
          .map((layer) => `${layer.method} ${route.path.replace(/:(\w+)/g, "{$1}")}`)
          .slice(0, 1)
      : [],
  );

  expect(documented.sort()).toEqual(actual.sort());
});

test("the API docs describe every field that is returned", async () => {
  const token = tokenFor(newUserId());
  const ride = await createRide(1);

  const booked = await bookRide(ride.id, token);
  const single = await api<object>(`/bookings/${String(booked.body.id)}`, { token });
  const list = await api<{ bookings: object[] }>("/bookings", { token });

  expect(Object.keys(booked.body).sort()).toEqual(fieldsOf("Booking"));
  expect(Object.keys(single.body).sort()).toEqual(fieldsOf("Booking"));
  expect(Object.keys(list.body).sort()).toEqual(fieldsOf("BookingPage"));
  expect(Object.keys(list.body.bookings[0] ?? {}).sort()).toEqual(
    fieldsOf("ListedBooking"),
  );
});
