import { useState } from "react";
import { BookingRow } from "../components/BookingRow";
import { useBookings } from "../hooks/use-bookings";
import { useDebouncedValue } from "../hooks/use-debounced-value";

const SEARCH_DELAY_MS = 300;

export function MyBookings() {
  const [search, setSearch] = useState("");
  const settledSearch = useDebouncedValue(search.trim(), SEARCH_DELAY_MS);
  const { status, bookings, ...pages } = useBookings(settledSearch);

  const isEmpty = status === "ready" && bookings.length === 0;

  return (
    <>
      <h1>My Bookings</h1>
      <input
        type="search"
        value={search}
        onChange={(event) => {
          setSearch(event.target.value);
        }}
        placeholder="Search by pickup address"
        aria-label="Search by pickup address"
        maxLength={200}
      />
      {pages.hasPages && (
        <nav aria-label="Pages">
          <button
            type="button"
            onClick={pages.showPrevious}
            disabled={!pages.hasPrevious}
          >
            Previous
          </button>
          <button type="button" onClick={pages.showNext} disabled={!pages.hasNext}>
            Next
          </button>
        </nav>
      )}
      {status === "loading" && <p role="status">Loading bookings…</p>}
      {isEmpty && <p role="status">No bookings found.</p>}
      {status === "error" && (
        <p role="alert">
          Could not load bookings.{" "}
          <button type="button" onClick={pages.retry}>
            Try again
          </button>
        </p>
      )}
      <ul aria-busy={status === "loading"}>
        {bookings.map((booking) => (
          <li key={booking.id}>
            <BookingRow booking={booking} />
          </li>
        ))}
      </ul>
    </>
  );
}
