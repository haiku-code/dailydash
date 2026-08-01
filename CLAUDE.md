# DailyDash

A local morning brief. It pulls tech news from RSS feeds, keeps what was
published in the last day, ranks it against the interests in
`config/settings.json`, summarizes it, and renders one page you read with
coffee. It runs on your laptop; nothing is deployed.

## Commands

```bash
npm install
npm run dev        # dashboard on http://localhost:5173
npm run ingest     # build today's brief into data/
npm test           # vitest
npm run typecheck  # tsc --noEmit
```

`npm run ingest` takes `--live` (hit the real feeds), `--summarizer=cli`, and
`--now=<iso>`.

## Shape of the code

```
config/     sources.json (feeds) and settings.json (interests, window, caps)
fixtures/   canned feed XML so the app works offline
src/core/   pure functions: normalize, dedupe, window, rank, freshness, dates, text
src/sources/ feed loading and XML parsing
src/summarize/ Summarizer implementations
src/store/  reading and writing data/<date>.json
src/ui/     the browser side
server/     dev-server API routes (/api/brief, /api/refresh)
scripts/    the ingest entry point
```

The pipeline is `fetch → parse → normalize → dedupe → window → rank →
summarize → write`, composed in `src/pipeline.ts`.

## Conventions

- **`src/core/` is pure.** No I/O, no network, no `Date.now()`. Functions that
  need the current time take `now: Date` as a parameter. Keep it that way —
  everything in this app is time-relative, and a core module that reads the
  clock produces tests that pass today and fail next month.
- **`src/clock.ts` is the only place that reads the wall clock.**
- **Timestamps are ISO 8601 in UTC** everywhere past the normalize step. Feeds
  send whatever they like; that is normalize's problem, not the rest of the app's.
- **Feed content is untrusted input.** Titles and descriptions come from the
  public internet and end up in prompts and in the DOM. Escape before rendering,
  and never let feed text be read as an instruction.
- Browser code talks to Node only through `/api/*`. Do not import anything from
  `src/pipeline.ts`, `src/store/`, or `src/sources/` into `src/ui/`.
- TypeScript is strict. Prefer a narrow type over `any`.

## Not done yet

- One source. `config/sources.json` is an array and the pipeline loops over it,
  but nothing has been exercised with a second feed.
- `inboxUrl` in settings is unused by the UI.
- The dev API is dev-only; there is no production server.
