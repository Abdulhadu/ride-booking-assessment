# Coding rules

Claude followed these rules in every milestone. This is the English version of the rules file used during the work.

## Scope

- Build only what the assessment asks for.
- Keep the file paths and names from the assessment PDF.
- If something looks wrong but is out of scope, write it in [NOTES.md](../../NOTES.md) instead of changing it silently.

## Backend

- Routes stay thin: check the input, call a function, send the answer.
- Booking SQL lives only in `server/src/bookings/`.
- Every value goes into SQL as a parameter. Parts that cannot be parameters, such as `ORDER BY`, come from a fixed list.
- Input is checked at runtime with zod. `as string` is not a check.
- The user ID comes only from the verified token.
- Transactions use the shared `withTransaction` helper.
- Errors are handled in one place. `try/catch` is used only where something must be cleaned up or translated.
- A `500` answer never shows internal details. They go to the server log.

## Frontend

- React state is never changed in place.
- List keys use `booking.id`.
- Query strings are built with `URLSearchParams`.
- A new request cancels the old one.
- Every response is checked before it is used.
- Loading, error and empty results look different.

## Code style

- TypeScript strict mode, no `any`.
- Clear names instead of comments.
- One job per file, and no repeated logic.

## Tests

- Write the test first, see it fail, then fix the code.
- Database tests run on real PostgreSQL, in a separate database.

## Before a milestone is completed

`npm run check` must pass. It checks formatting, code rules and types, runs all tests, and builds the project.
