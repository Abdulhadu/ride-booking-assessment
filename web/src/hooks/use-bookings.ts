import { useEffect, useState } from "react";
import { fetchBookings, type Booking } from "../api/bookings";

type LoadedPage = {
  search: string | null;
  cursor: number | null;
  attempt: number;
  status: "ready" | "error";
  bookings: Booking[];
  nextCursor: number | null;
};

const NOTHING_LOADED: LoadedPage = {
  search: null,
  cursor: null,
  attempt: 0,
  status: "ready",
  bookings: [],
  nextCursor: null,
};

export function useBookings(search: string) {
  const [position, setPosition] = useState({ search, cursors: [] as number[] });
  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState(NOTHING_LOADED);

  if (position.search !== search) setPosition({ search, cursors: [] });

  const { cursors } = position;
  const cursor = cursors.at(-1) ?? null;

  useEffect(() => {
    const request = new AbortController();
    const requested = { search, cursor, attempt };

    fetchBookings({ search, cursor, signal: request.signal })
      .then((page) => {
        if (request.signal.aborted) return;
        setLoaded({ ...requested, status: "ready", ...page });
      })
      .catch((error: unknown) => {
        if (request.signal.aborted) return;
        console.error(error);
        setLoaded((previous) => ({
          ...(previous.search === search ? previous : NOTHING_LOADED),
          ...requested,
          status: "error",
        }));
      });

    return () => {
      request.abort();
    };
  }, [search, cursor, attempt]);

  const isCurrent =
    loaded.search === search && loaded.cursor === cursor && loaded.attempt === attempt;
  const status = isCurrent ? loaded.status : "loading";
  const { bookings, nextCursor } = loaded;

  return {
    status,
    bookings,
    hasPages: cursors.length > 0 || loaded.cursor !== null || nextCursor !== null,
    hasPrevious: cursors.length > 0,
    hasNext: status === "ready" && nextCursor !== null,
    showPrevious: () => {
      setPosition({ search, cursors: cursors.slice(0, -1) });
    },
    showNext: () => {
      if (nextCursor !== null) setPosition({ search, cursors: [...cursors, nextCursor] });
    },
    retry: () => {
      setAttempt((previous) => previous + 1);
    },
  };
}
