# Plan · Share today's brief

## Context

DailyDash renders the morning brief on one page and there is no way to pass it
on. People screenshot it, and a screenshot has no working links.
`docs/PRD-share-brief.md` asks for one action that gets the whole brief out as
Markdown - readable and clickable wherever it lands.

The feature is additive and entirely client-side. The brief is already in
memory in the browser (`current.brief` in `src/ui/main.ts:22`), so nothing about
collection, ranking, balancing or rendering changes, and no server route is
needed.

### Decisions taken before planning

Four things the PRD left open, now settled:

1. **Placement.** The PRD says "next to Refresh", but there is no Refresh in the
   header - `#refresh` lives inside `renderBanner` (`src/ui/render.ts:78`), which
   returns `''` when the brief is fresh. Both controls go in the persistent
   `.topbar > nav`, before the theme toggle.
2. **Date line.** `# DailyDash - 22 August 2026` - a hyphen, not the PRD's em
   dash, and the local calendar day of `brief.fetchedAt`.
3. **Grouping.** Source groups in config order. Articles only; the export does
   not carry the "feed did not answer" note the page shows.
4. **Summary line.** `summary ?? excerpt`, mirroring the card
   (`src/ui/render.ts:61`). Bullet has no second line when both are empty.

## What changes

Split for execution into `docs/tasks/1-markdown.md` (the serializer),
`docs/tasks/2-copy.md` (the clipboard control) and `docs/tasks/3-download.md`
(the file). Each stands alone; 2 depends on 1, and 3 on both. This document is
the whole-feature design behind them.

### New · `src/core/markdown.ts`

The whole serializer, as one pure function. Lives in `src/core/` because it is a
pure transform of a `Brief`; the purity hook (`.claude/hooks/core-purity.cjs`)
will enforce that it never reads the clock, which is exactly the constraint we
want. `new Date(brief.fetchedAt)` is fine - the hook only blocks the
no-argument form.

- `briefStamp(brief: Brief | null, now: Date): Date` - the instant the brief
  belongs to: `new Date(brief.fetchedAt)`, falling back to `now` when the brief
  is null or the timestamp is unparseable. Exported rather than private because
  the download filename must name the same day as the heading.
- `briefToMarkdown(brief: Brief | null, now: Date): string`
  - Heading: `# DailyDash - {formatLongDate(briefStamp(brief, now))}`.
  - Groups: iterate `brief.sources` (documented as config order in
    `src/types.ts:71`) and select `articles.filter(a => a.source === status.id)`.
    A source contributing nothing gets no heading. Any article whose source is
    not in `sources` - old briefs written before that field existed, the case
    `tests/render.test.ts:103` already guards - falls into a trailing pass in
    first-appearance order, so nothing is silently dropped.
  - Group heading label: `article.sourceName || article.source`, the same
    fallback `renderArticle` uses (`src/ui/render.ts:47`).
  - Bullet: `- [{title}]({url})` then, when there is text, a two-space-indented
    continuation line carrying `summary ?? excerpt`.
  - Empty morning (no articles, or `brief === null`): keep the heading, then one
    honest line. Never returns an empty string.

Three private helpers, all new - nothing in the repo escapes for Markdown today
(`src/ui/render.ts`'s `escapeHtml` is HTML-specific and not exported;
`src/ui/workshop.ts`'s `renderMarkdown` goes the other direction). None are
exported; they are implementation detail of this file.

- `escapeLinkText(value: string): string` - collapse all whitespace to single
  spaces, then backslash-escape `\`, `[` and `]`. Feed titles are untrusted and
  a bare `]` truncates the link.
- `formatUrl(url: string): string` - returns `url` unchanged, or `<url>` when it
  contains `(`, `)`, `<`, `>` or whitespace (CommonMark's angle-bracket
  destination form). Drops the article entirely if `url` is empty - a bullet
  with a dead link fails the PRD's success criterion.
- `escapeBody(value: string): string` - collapse whitespace to single spaces,
  then escape a line-leading `#`, `-`, `+`, `>` or `N.` so the indented
  continuation line cannot open a new block.

### The exact output contract

Two sources, one of which contributed an article with no summary:

```markdown
# DailyDash - 22 August 2026

## Geektime

- [שלוש הודעות שפתחו את כנס המפתחים](https://www.geektime.co.il/example-1)
  משפט אחד שמסכם על מה הכתבה.

## Ynet Tech

- [הסטארטאפ הישראלי שגייס 40 מיליון דולר](https://www.ynet.co.il/example-2)
```

Rules the tests pin down: one blank line after the `#` heading, one blank line
before and after each `##` heading, no blank line between bullets in a group,
the continuation line indented exactly two spaces, and the file ends with a
single trailing newline.

A morning with nothing in it:

```markdown
# DailyDash - 22 August 2026

_No stories in this brief._
```

That sentence is a copy decision, not a technical one - it deliberately avoids
the page's `.empty` text ("Run `npm run ingest` or hit refresh"), which is an
instruction to the person running the app and reads as nonsense in a document
sent to someone else. Say so if you want different wording.

### `src/core/dates.ts` · two new exports

The file already owns every date format in the app; there is no long-date
formatter and no `Intl` usage anywhere in `src/`. Hand-roll both, so output does
not shift with the runtime's ICU build and tests stay stable.

- `formatLongDate(d: Date): string` → `"22 August 2026"`. Local getters, matching
  `formatFeedTime`'s existing local-time convention. Add a `MONTH_NAMES` array
  next to the existing `MONTHS` parse map.
- `formatDayKey(d: Date): string` → `"2026-08-22"`, local getters. Lands with
  task 3, the only thing that needs it. Used for the download filename so the
  filename and the heading always name the same day.
  Deliberately *not* `dailyFileName`'s `toISOString().slice(0,10)`
  (`src/store/daily.ts:10`), which is the UTC day - reusing it would let the file
  say one date and the heading inside it say another for runs after 21:00 local.

### `src/ui/render.ts` · two buttons in the header

In `renderBrief`'s `.topbar > nav` (`:154-160`), before the theme toggle:

```html
<button class="share" data-action="copy-markdown" type="button" title="Copy as Markdown">Copy</button>
<button class="share" data-action="save-markdown" type="button" title="Download as Markdown">Save</button>
```

English labels and LTR, matching the chrome convention the file documents at
`:19`. `data-action` rather than an id, so the existing delegated listener picks
them up - the `#refresh` id is the odd one out, not the pattern. Rendered
unconditionally, including on an empty brief, so the empty-morning export is
reachable.

### `src/ui/main.ts` · wiring

Import `briefToMarkdown` and `briefStamp` from `../core/markdown`, and
`formatDayKey` from `../core/dates`. This is allowed: CLAUDE.md bars `src/ui/` from importing
`src/pipeline.ts`, `src/store/` and `src/sources/` - not `src/core/`, which
`render.ts` already imports from.

Four additions, placed after `refresh()` (`:59-75`) and before `toggleTheme()`:

- `function flash(button, message, ms): void` - extracted from the label-swap
  already inside `refresh()`: remember `textContent`, set `message`, restore on a
  `setTimeout`. `refresh()`'s failure branch is rewritten to call it, so there is
  one transient-feedback mechanism rather than three copies of the same
  `setTimeout`. This is the only such precedent in the codebase - there is no
  toast component to reuse.
- `function currentMarkdown(): string | null` - `null` when `current` is unset,
  otherwise `briefToMarkdown(current.brief, systemNow())`. Both controls go
  through it, so Copy and Save can never produce different bytes. Note it
  exports `current.brief` whichever tab is visible; the brief is the brief.
- `async function copyMarkdown(button: HTMLButtonElement): Promise<void>` -
  bail if `currentMarkdown()` is null. `await navigator.clipboard.writeText(text)`
  inside try/catch, with `navigator.clipboard?.writeText` guarded so an insecure
  context takes the failure path rather than throwing a `TypeError`. Success:
  `flash(button, 'Copied', 2000)`. Failure: `console.error(error)` then
  `flash(button, 'Copy failed', 2500)`. That failure branch is the PRD's "don't
  leave the user believing it worked".
- `function saveMarkdown(button: HTMLButtonElement): void` - `new Blob([text],
  { type: 'text/markdown;charset=utf-8' })`, `URL.createObjectURL`, a detached
  `<a>` with `href` and `download` set to
  `` `dailydash-${formatDayKey(briefStamp(current.brief, systemNow()))}.md` ``,
  then `.click()`, then
  `URL.revokeObjectURL` in a `finally`. On throw: `flash(button, 'Save failed',
  2500)`. No new dependency - the project has one runtime dep and hand-rolls the
  rest.

Two branches in the existing delegated click listener (`:111`), placed with the
other `data-action` branches and above the `.tab` branch, in the same
`closest` + early-`return` shape the file already uses:

```ts
const copyButton = target.closest<HTMLButtonElement>('[data-action="copy-markdown"]');
if (copyButton) { void copyMarkdown(copyButton); return; }

const saveButton = target.closest<HTMLButtonElement>('[data-action="save-markdown"]');
if (saveButton) { saveMarkdown(saveButton); return; }
```

### `src/ui/styles.css`

Two existing selector lists gain `.share`, so the buttons inherit the quiet
header pill look rather than the banner's accent CTA style:

- `.tab, .inbox, .theme-toggle` (`:122-136`) - the base pill.
- `.tab:hover, .inbox:hover, .theme-toggle:hover` (`:138-142`) - the hover state.
  Easy to miss; without it the new buttons are the only dead-feeling controls in
  the nav.

Then one new rule, placed next to the `.theme-toggle` padding override at
`:154-157` which sets the precedent for per-control tweaks inside that group:

```css
/* Copy and Save swap their label to report the outcome ("Copied", "Copy
 * failed"). Reserving the width keeps the swap from shoving the theme toggle
 * sideways mid-click. */
.share {
  min-width: 4.5rem;
}

.share:disabled {
  opacity: 0.6;
  cursor: default;
}
```

All colours come from the existing `var(--*)` tokens - the file's own header
comment states nothing below the token blocks hardcodes a hex or an rgba.

### New · `tests/markdown.test.ts`

Follows `tests/render.test.ts` exactly: `environment: 'node'`, local
`article()` / `brief()` factories over `Partial<Article>` / `Partial<Brief>`,
plain string assertions. No DOM, no jsdom - which is the point of keeping the
serializer pure and separate from the wiring.

`describe('the brief as Markdown')`
- `it('groups the articles under a heading per source')` - two sources, assert
  both `## Geektime` and `## Ynet Tech` appear.
- `it('orders the groups the way the sources are configured')` - build a brief
  whose `articles` interleave ynet-first (what `interleaveBySource` actually
  produces) while `sources` is `[geektime, ynet]`; assert
  `indexOf('## Geektime') < indexOf('## Ynet Tech')`.
- `it('gives every article a working link')` - assert `- [<title>](<url>)`
  appears verbatim for each article.
- `it('labels a group with the display name, not the config slug')` - mirrors
  the existing render test at `tests/render.test.ts:42`.
- `it('leaves out a source that contributed nothing')` - a configured source
  with no articles gets no `##` heading.

`describe('the summary line')`
- `it('falls back to the excerpt when there is no summary')`
- `it('omits the line entirely when there is neither')` - assert the bullet is
  followed by a blank line or end-of-string, not by an empty indented line.

`describe('feed text cannot break the document')` - the untrusted-input rule in
CLAUDE.md, applied to Markdown rather than to the DOM.
- `it('escapes brackets in a headline')` - title `'למה [לא] כדאי'`, assert the
  url still appears inside the link destination.
- `it('wraps a url containing parentheses')` - assert the angle-bracket form.
- `it('does not let a summary open a new block')` - summary starting `'# '`,
  assert the output has no second line-initial `#` heading.
- `it('drops an article with no url')` - a dead link fails the PRD's success
  criterion, so the bullet must not be emitted at all.

`describe('a morning with nothing in it')`
- `it('keeps the heading and says so on one line')`
- `it('never returns an empty string')`
- `it('dates itself from now when there is no brief at all')` - `null` brief.

`describe('briefs written before per-source status existed')`
- `it('still groups them')` - a `Brief` cast without `sources`, the same shape
  `tests/render.test.ts:103` already guards; assert both group headings appear.

`describe('the dated heading')` - covers the two new `dates.ts` exports, kept
here because they exist only to serve this export.
- `it('writes the day in long form')` - `formatLongDate` gives `'22 August 2026'`.
- `it('does not use an em dash')` - assert the output contains no `—`. Cheap,
  and it is the one detail that silently drifts back the moment someone copies
  the PRD's example.
- `it('pads a single-digit day in the filename key')` - `formatDayKey` gives
  `'2026-08-05'`.
- `it('keeps the filename key and the heading on the same day')` - one `Date`
  through both formatters, assert they name the same calendar day.

Note for whoever writes these: `formatLongDate` and `formatDayKey` use local
getters, so any test asserting an exact date string must pick an instant that
lands on the same calendar day in every plausible timezone - mid-day UTC, not
midnight. `tests/render.test.ts` already sets its fixtures this way (`NOW` is
`20:00Z`, `publishedAt` is `19:00Z`).

### `tests/render.test.ts` · one added block

`describe('sharing the brief')`
- `it('puts a copy and a save control in the header')` - assert the html
  contains `data-action="copy-markdown"` and `data-action="save-markdown"`.
- `it('offers them even on a morning with no articles')` -
  `brief({ articles: [] })`, same two assertions. This is the regression that
  matters: the controls must not end up conditional the way `#refresh` is.

### `CLAUDE.md` · one line

Add `src/core/markdown.ts` to the "Shape of the code" map.

## Verification

```bash
npm test          # new markdown suite + existing suites green
npm run typecheck
npm run dev       # http://localhost:5173
```

In the browser:

1. Click **Copy**, confirm the label flips to `Copied` and back, paste into a
   scratch `.md` file, and check every link opens the right article. Hebrew
   titles should survive intact and the file should have two `##` headings.
2. Click **Save**, confirm the download is named `dailydash-<today>.md` and its
   contents are byte-identical to what Copy produced.
3. Force the empty case, then repeat both:
   `npm run ingest -- --now=2027-01-01T00:00:00Z` writes a brief whose 24h
   window catches nothing. The export must still have the heading and the honest
   one-line body.
4. Force the copy-failure path from DevTools -
   `navigator.clipboard.writeText = () => Promise.reject(new Error('nope'))` -
   and confirm the button says `Copy failed` rather than succeeding silently.

Out of scope, unchanged, and worth confirming stayed that way: how articles are
collected, ranked, balanced or shown; the Refresh flow; any format other than
Markdown.
