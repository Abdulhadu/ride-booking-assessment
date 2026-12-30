import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import type { Booking } from "../src/api/bookings";
import { MyBookings } from "../src/pages/MyBookings";

type Reply = { status?: number; body: unknown };

const requests: URLSearchParams[] = [];
let reply: (query: URLSearchParams) => Reply | Promise<Reply>;

const booking = (id: number, address: string): Booking => ({
  id,
  pickup_address: address,
  status: "confirmed",
  created_at: "2026-01-01T10:00:00.000Z",
  driver: { name: `Driver ${id}`, phone: "+923001234567" },
});

const page = (bookings: Booking[], nextCursor: number | null = null): Reply => ({
  body: { bookings, nextCursor },
});

const typeSearch = (value: string) => {
  fireEvent.change(screen.getByRole("searchbox"), { target: { value } });
};

const searches = () => requests.map((query) => query.get("search"));

beforeEach(() => {
  requests.length = 0;
  vi.spyOn(console, "error").mockReturnValue(undefined);
  reply = () => page([booking(1, "Blue Area")]);
  vi.stubGlobal("fetch", async (url: string) => {
    const query = new URL(url, "http://localhost").searchParams;
    requests.push(query);
    const { status = 200, body } = await reply(query);
    return new Response(JSON.stringify(body), { status });
  });
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

test("shows bookings in server order with driver details", async () => {
  reply = () => page([booking(7, "Second Street"), booking(9, "First Street")]);
  render(<MyBookings />);

  await screen.findByText("Second Street");

  expect(screen.getAllByRole("listitem").map((item) => item.textContent)).toEqual([
    expect.stringContaining("Second Street"),
    expect.stringContaining("First Street"),
  ]);
  expect(screen.getByText("Driver 7, +923001234567")).toBeTruthy();
});

test("still shows a booking whose driver record is missing", async () => {
  reply = () => page([{ ...booking(1, "Blue Area"), driver: null }]);
  render(<MyBookings />);

  expect(await screen.findByText("Driver details unavailable")).toBeTruthy();
});

test("fast typing sends one request, for the final text", async () => {
  render(<MyBookings />);
  await screen.findByText("Blue Area");

  for (const text of ["m", "ma", "mar", "marina"]) typeSearch(text);

  await waitFor(() => {
    expect(searches()).toEqual(["", "marina"]);
  });
});

test("sends the whole search text, including &", async () => {
  render(<MyBookings />);
  await screen.findByText("Blue Area");

  typeSearch("marina & co");

  await waitFor(() => {
    expect(searches()).toEqual(["", "marina & co"]);
  });
});

test("a late response for an old search does not replace newer results", async () => {
  const slow = Promise.withResolvers<Reply>();
  reply = (query) =>
    query.get("search") === "old"
      ? slow.promise
      : page([booking(2, `Result for "${query.get("search") ?? ""}"`)]);
  render(<MyBookings />);
  await screen.findByText('Result for ""');

  typeSearch("old");
  await waitFor(() => {
    expect(searches()).toContain("old");
  });
  typeSearch("new");
  await screen.findByText('Result for "new"');
  slow.resolve(page([booking(3, "Stale result")]));
  await new Promise((resolve) => setTimeout(resolve, 50));

  expect(screen.queryByText("Stale result")).toBeNull();
  expect(screen.getByText('Result for "new"')).toBeTruthy();
});

const button = (name: string) => screen.getByRole<HTMLButtonElement>("button", { name });

test("moves between pages and only ever renders one page of rows", async () => {
  const pageOf = (first: number, next: number | null) =>
    page(
      Array.from({ length: 50 }, (_, i) => booking(first - i, `Address ${first - i}`)),
      next,
    );
  reply = (query) => {
    const cursor = query.get("cursor");
    if (cursor === "101") return pageOf(100, 51);
    if (cursor === "51") return pageOf(50, null);
    return pageOf(150, 101);
  };
  render(<MyBookings />);
  await screen.findByText("Address 150");
  expect(button("Previous").disabled).toBe(true);

  fireEvent.click(button("Next"));
  await screen.findByText("Address 100");
  expect(screen.getAllByRole("listitem")).toHaveLength(50);
  expect(screen.queryByText("Address 150")).toBeNull();

  fireEvent.click(button("Next"));
  await screen.findByText("Address 50");
  expect(screen.getAllByRole("listitem")).toHaveLength(50);
  expect(button("Next").disabled).toBe(true);

  fireEvent.click(button("Previous"));
  await screen.findByText("Address 100");
  fireEvent.click(button("Previous"));
  await screen.findByText("Address 150");
  expect(requests.map((query) => query.get("cursor"))).toEqual([
    null,
    "101",
    "51",
    "101",
    null,
  ]);
});

test("a new search starts again from the first page", async () => {
  reply = (query) =>
    query.get("cursor")
      ? page([booking(1, "Older booking")])
      : page([booking(2, `Newest for "${query.get("search") ?? ""}"`)], 2);
  render(<MyBookings />);
  await screen.findByText('Newest for ""');
  fireEvent.click(button("Next"));
  await screen.findByText("Older booking");

  typeSearch("marina");
  await screen.findByText('Newest for "marina"');

  expect(requests.at(-1)?.get("cursor")).toBeNull();
  expect(button("Previous").disabled).toBe(true);
});

test("clearing a search returns to the first page, not the page used before it", async () => {
  reply = (query) =>
    query.get("cursor")
      ? page([booking(1, "Older booking")])
      : page([booking(2, `Newest for "${query.get("search") ?? ""}"`)], 2);
  render(<MyBookings />);
  await screen.findByText('Newest for ""');
  fireEvent.click(button("Next"));
  await screen.findByText("Older booking");
  typeSearch("marina");
  await screen.findByText('Newest for "marina"');

  typeSearch("");

  expect(await screen.findByText('Newest for ""')).toBeTruthy();
  expect(requests.map((query) => query.get("cursor"))).toEqual([null, "2", null, null]);
  expect(button("Previous").disabled).toBe(true);
});

test("a single page of bookings has no page buttons", async () => {
  render(<MyBookings />);
  await screen.findByText("Blue Area");

  expect(screen.queryByRole("button")).toBeNull();
});

test.for<[string, unknown]>([
  ["null", null],
  ["the old array shape", [booking(1, "Blue Area")]],
  ["no list", { nextCursor: null }],
  ["a booking without an address", { bookings: [{ id: 1 }], nextCursor: null }],
  [
    "an invalid date",
    { bookings: [{ ...booking(1, "Blue Area"), created_at: "soon" }], nextCursor: null },
  ],
])(
  "a successful response with %s shows an error instead of crashing",
  async ([, body]) => {
    reply = () => ({ body });
    render(<MyBookings />);

    expect((await screen.findByRole("alert")).textContent).toContain("Could not load");
  },
);

test("an empty result is not shown as an error", async () => {
  reply = () => page([]);
  render(<MyBookings />);

  expect(await screen.findByText("No bookings found.")).toBeTruthy();
  expect(screen.queryByRole("alert")).toBeNull();
});

test("a failed request shows an error and can be retried", async () => {
  reply = () => ({ ...page([]), status: 500 });
  render(<MyBookings />);
  expect((await screen.findByRole("alert")).textContent).toContain("Could not load");
  expect(screen.queryByText("No bookings found.")).toBeNull();

  reply = () => page([booking(1, "Blue Area")]);
  fireEvent.click(screen.getByRole("button", { name: "Try again" }));

  expect(await screen.findByText("Blue Area")).toBeTruthy();
  expect(screen.queryByRole("alert")).toBeNull();
});

test("a failed next page keeps the rows on screen and can be retried", async () => {
  let isDown = true;
  reply = (query) => {
    if (!query.get("cursor")) return page([booking(2, "Newer booking")], 2);
    return isDown ? { status: 500, body: {} } : page([booking(1, "Older booking")]);
  };
  render(<MyBookings />);
  await screen.findByText("Newer booking");

  fireEvent.click(button("Next"));
  await screen.findByRole("alert");
  expect(screen.getByText("Newer booking")).toBeTruthy();

  isDown = false;
  fireEvent.click(button("Try again"));
  expect(await screen.findByText("Older booking")).toBeTruthy();
});

test("a failed search does not leave the old results on screen", async () => {
  reply = (query) =>
    query.get("search") ? { status: 500, body: {} } : page([booking(2, "Old result")]);
  render(<MyBookings />);
  await screen.findByText("Old result");

  typeSearch("marina");
  await screen.findByRole("alert");

  expect(screen.queryByText("Old result")).toBeNull();
});
