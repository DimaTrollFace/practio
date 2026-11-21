# dates

Pure, framework-free date and time helpers shared by the API and the web app.

- `dayjs` — the configured Day.js (utc, timezone, customParseFormat, isoWeek,
  localizedFormat). Import `dayjs` from this package, not from `dayjs`.
- `time` — `HH:mm` wall-clock times ↔ minutes since midnight.
- `day-of-week` — ISO days of the week (Monday = 1).
- `time-range` — overlap of minute ranges within a day.

## Running unit tests

Run `nx test dates` to execute the unit tests via [Vitest](https://vitest.dev/).
