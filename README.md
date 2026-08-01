# DailyDash ☕

Your morning brief: tech news from the last 24 hours, summarized, on one page.

Open it with your coffee instead of five tabs.

## Requirements

- Node 20 or newer

## Getting started

```bash
npm install
npm run ingest     # builds today's brief from the bundled fixtures
npm run dev        # http://localhost:5173
```

That first run needs no network and no API key. The bundled fixtures stand in
for the real feeds, so the dashboard has something to show immediately.

## Making it yours

Edit `config/settings.json`:

```json
{
  "interests": ["ai", "agents", "developer tools", "security", "startups"],
  "windowHours": 24,
  "freshnessThresholdHours": 12,
  "maxArticles": 8,
  "inboxUrl": ""
}
```

`interests` drives the ranking — put your own topics in. `windowHours` is how
far back "recent" reaches. `freshnessThresholdHours` is when the dashboard
starts nagging you to refresh.

Feeds live in `config/sources.json`.

## Live feeds

```bash
npm run ingest -- --live
```

Fetches the real RSS instead of the fixtures.

## Better summaries

The default summarizer is extractive: it takes the first couple of sentences of
each item. Serviceable, deterministic, offline.

If you have the Claude Code CLI installed and logged in:

```bash
npm run ingest -- --summarizer=cli
```

This shells out to `claude -p` and uses the session you are already
authenticated with, so there is no API key to manage. If the call fails or
returns something unusable, the brief falls back to extractive summaries rather
than failing.

Worth saying plainly: calling a local CLI from an application is a convenience
that makes sense for a tool running on your own laptop. A deployed service
would call the API with its own key.

## Refreshing

The dashboard shows a banner when the brief on screen is older than your
threshold. The button re-runs the pipeline and rewrites today's file.

From the terminal, `npm run ingest` does the same thing.

## Testing

```bash
npm test
npm run typecheck
```

## Notes

The fixtures under `fixtures/` are synthetic — invented headlines in the shape
of a real feed, with the inconsistencies real feeds have. Their publish dates
are shifted forward at read time so the offline brief always looks current.
