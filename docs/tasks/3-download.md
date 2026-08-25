# Task 3 · Save it

**Blocked on tasks 1 and 2.** This task calls `briefToMarkdown` and
`briefStamp` from `src/core/markdown.ts` (task 1) and reuses the `flash`,
`currentMarkdown` and `.share` pieces added in task 2. Do not start until both
have landed.

## Background

DailyDash renders the morning brief on one page and there is no way to pass it
on, so people send screenshots and screenshots have no working links.

Task 2 put the brief on the clipboard. A clipboard is fine for sending
something now; it is no good for keeping one. This task saves the same content
as a file.

## Goal

A **Save** control next to Copy in the page header. One click downloads exactly
the same Markdown that Copy produces, as a file named for the day the brief
belongs to, so a copy kept for later still says which morning it is.

Same content, same day, no second code path.

## How

Client-side only - a `Blob` and a `download` link. No API route, no new
dependency; the project has one runtime dependency and hand-rolls the rest.

### `src/core/dates.ts` · one new export

- `formatDayKey(d: Date): string` returning `"2026-08-22"`, using local getters
  (`getFullYear`, `getMonth`, `getDate`), zero-padded.

Use local getters deliberately, and do **not** reuse `dailyFileName` from
`src/store/daily.ts`. That helper is `toISOString().slice(0, 10)`, which is the
**UTC** day; the heading inside the document comes from `formatLongDate`, which
is local. Reusing the UTC form would let a file downloaded after 21:00 Israel
time be named one date while the heading inside it reads the next - the exact
confusion this feature exists to avoid.

### `src/ui/render.ts` · one button in the header

In `renderBrief`, inside `.topbar > nav`, immediately after the Copy button
added in task 2 and before the theme toggle:

```html
<button class="share" data-action="save-markdown" type="button" title="Download as Markdown">Save</button>
```

It already picks up the `.share` styling task 2 added. Rendered
unconditionally, including on a morning with no articles.

### `src/ui/main.ts` · wiring

Add `briefStamp` to the existing `../core/markdown` import and `formatDayKey`
to the existing `../core/dates` import.

One addition, placed beside `copyMarkdown`:

- `function saveMarkdown(button: HTMLButtonElement): void`
  - Get the text from `currentMarkdown()` (task 2's helper); return early on
    `null`. Both controls must go through it, so Copy and Save can never
    produce different bytes.
  - Derive the filename from the same instant the heading uses:
    `` `dailydash-${formatDayKey(briefStamp(current.brief, systemNow()))}.md` ``.
  - `new Blob([text], { type: 'text/markdown;charset=utf-8' })`, then
    `URL.createObjectURL`, a detached `<a>` with `href` and `download` set,
    `.click()`, and `URL.revokeObjectURL(url)` in a `finally` so the object url
    is released whether or not the click threw.
  - Wrap the whole thing in try/catch and, on throw,
    `console.error(error)` then `flash(button, 'Save failed', 2500)` - task 2's
    helper. A download that silently does nothing is the same failure mode the
    PRD calls out for Copy.

One branch in the delegated click listener, next to the copy branch:

```ts
const saveButton = target.closest<HTMLButtonElement>('[data-action="save-markdown"]');
if (saveButton) { saveMarkdown(saveButton); return; }
```

### `tests/render.test.ts` · extend task 2's block

Tests run under `environment: 'node'` - no jsdom, no `@testing-library`, so the
assertions are `toContain` on the string `renderBrief` returns, matching every
other test in the file.

In `describe('sharing the brief')`, extend the two existing cases to assert
`data-action="save-markdown"` alongside `data-action="copy-markdown"` - both in
the normal case and in the `brief({ articles: [] })` case.

### `tests/markdown.test.ts` · two added cases

In `describe('the dated heading')`:
- `it('pads a single-digit day in the filename key')` - `formatDayKey` gives
  `'2026-08-05'`.
- `it('keeps the filename key and the heading on the same day')` - put one
  `Date` through `formatLongDate` and `formatDayKey` and assert they name the
  same calendar day.

Both formatters use local getters, so any test asserting an exact date string
must pick an instant that lands on the same calendar day in every plausible
timezone - mid-day UTC, never midnight. The existing fixtures in
`tests/render.test.ts` already follow this.

## Done when

`npm test` and `npm run typecheck` pass; and with `npm run dev` running,
clicking **Save** downloads `dailydash-<today>.md`, its contents are identical
to what **Copy** puts on the clipboard, and the date in the filename matches the
date in the `# DailyDash - ...` heading inside it. Run
`npm run ingest -- --now=2027-01-01T00:00:00Z` to force an empty brief and
confirm Save still produces a file with the heading and the one-line body
rather than nothing at all.
