# Task 1 · The brief as Markdown

Nothing blocks this. Tasks 2 and 3 both import what this task builds, so it
lands first.

## Background

DailyDash renders the morning brief on one page and there is no way to pass it
on, so people send screenshots and screenshots have no working links.

Before anything can be copied or downloaded, the brief has to exist as text.
This task builds that serializer and nothing else - no buttons, no UI.

## Goal

A pure function that turns a `Brief` into the Markdown document someone would
want to receive: every article the page is showing, with a headline, a working
link, its source, and its summary, grouped by source and dated. A morning with
no articles still produces an honest document rather than an empty file.

Done when `briefToMarkdown` exists, is covered by tests, and produces exactly
the output below. Nothing in the UI calls it yet.

### The output contract

Two sources, where the second contributed an article that has no summary:

```markdown
# DailyDash - 22 August 2026

## Geektime

- [שלוש הודעות שפתחו את כנס המפתחים](https://www.geektime.co.il/example-1)
  משפט אחד שמסכם על מה הכתבה.

## Ynet Tech

- [הסטארטאפ הישראלי שגייס 40 מיליון דולר](https://www.ynet.co.il/example-2)
```

One blank line after the `#` heading, one blank line before and after each `##`
heading, no blank line between bullets inside a group, the continuation line
indented exactly two spaces, and a single trailing newline at the end.

A morning with nothing in it keeps the heading and says so on one line:

```markdown
# DailyDash - 22 August 2026

_No stories in this brief._
```

That wording deliberately avoids the page's own empty-state text ("Run
`npm run ingest` or hit refresh") - that is an instruction to the person running
the app, and it reads as nonsense in a document sent to somebody else.

## How

### New · `src/core/markdown.ts`

Lives in `src/core/` because it is a pure transform of a `Brief`. A repo hook
(`.claude/hooks/core-purity.cjs`) blocks `Date.now()`, no-argument `new Date()`
and `fetch(` anywhere under `src/core/`, so this file takes the current time as
a parameter and never reads a clock. `new Date(someString)` is fine - only the
no-argument form is blocked.

The shapes it works with are all in `src/types.ts`: `Brief` has `fetchedAt`
(ISO 8601 UTC), `sources: SourceStatus[]` (one entry per configured source, in
config order) and `articles: Article[]`. An `Article` has `title`, `url`,
`source` (the config slug, e.g. `"ynet"`), `sourceName` (the display name, e.g.
`"Ynet Tech"`), `publishedAt`, `excerpt`, `tags` and an optional `summary`.

Two exports:

- `briefStamp(brief: Brief | null, now: Date): Date` - the instant this brief
  belongs to: `new Date(brief.fetchedAt)`, falling back to `now` when the brief
  is null or the timestamp does not parse. Exported because task 3 names the
  download file after the same day this heading shows, and the two must never
  disagree.
- `briefToMarkdown(brief: Brief | null, now: Date): string` - the document.
  - Heading: `# DailyDash - ${formatLongDate(briefStamp(brief, now))}`.
  - Groups: iterate `brief.sources` and, for each, take
    `articles.filter((a) => a.source === status.id)`. That gives config order
    for free. A source that contributed nothing gets no heading at all.
  - `brief.articles` is a flat array, not grouped - the pipeline's `balance`
    step interleaves the sources round-robin, so grouping here deliberately
    discards that ordering. Inside a group, keep the articles in the order they
    appear in the array.
  - Old briefs on disk have no `sources` array at all. Any article whose source
    is not covered by `brief.sources` falls into a trailing pass, grouped in
    first-appearance order, so nothing is silently dropped.
  - Group heading: `article.sourceName || article.source`. The same fallback
    `renderArticle` uses in `src/ui/render.ts`, for briefs written before
    `sourceName` was stored.
  - Bullet: `- [${escapeLinkText(title)}](${formatUrl(url)})`. Then, when there
    is text, a two-space-indented line carrying `escapeBody(summary ?? excerpt)`.
    Mirroring the card, which does exactly that fallback.
  - No articles, or a null brief: heading, blank line, the one-line body above.
    Never returns an empty string.

Three private helpers, not exported. Feed titles and summaries come off the
public internet, and CLAUDE.md treats them as untrusted; here the risk is
structural rather than script injection - a stray bracket silently truncates a
link, and a stray `#` silently opens a heading. Nothing in the repo escapes for
Markdown today: `escapeHtml` in `src/ui/render.ts` is HTML-specific and not
exported, and `renderMarkdown` in `src/ui/workshop.ts` goes the other direction.

- `escapeLinkText(value: string): string` - collapse all whitespace to single
  spaces, then backslash-escape `\`, `[` and `]`.
- `formatUrl(url: string): string` - the url as-is, or wrapped in `<...>` when
  it contains `(`, `)`, `<`, `>` or whitespace (CommonMark's angle-bracket
  destination form).
- `escapeBody(value: string): string` - collapse whitespace to single spaces,
  then escape a line-leading `#`, `-`, `+`, `>` or `N.`.

An article with an empty `url` is dropped entirely rather than emitted as a
bare headline. The whole point of the feature is that the links work.

### `src/core/dates.ts` · one new export

This file already owns every date format in the app, and there is no long-date
formatter in it. There is also no `Intl` usage anywhere in `src/` - hand-roll
this one, so the output cannot shift with the runtime's ICU build and the tests
stay stable.

- `formatLongDate(d: Date): string` returning `"22 August 2026"`. Add a
  `MONTH_NAMES` array beside the existing `MONTHS` parse map, and use local
  getters (`getDate`, `getMonth`, `getFullYear`) to match the local-time
  convention `formatFeedTime` already sets in the same file.

Note the hyphen in `DailyDash - 22 August 2026`. The PRD's example uses an em
dash; this repo does not use them.

### New · `tests/markdown.test.ts`

Tests run under `environment: 'node'` (see `vitest.config.ts`) - there is no
jsdom and no `@testing-library`, and this task needs neither. Follow
`tests/render.test.ts`: local `article()` / `brief()` factories over
`Partial<Article>` / `Partial<Brief>`, plain string assertions.

`describe('the brief as Markdown')`
- `it('groups the articles under a heading per source')`
- `it('orders the groups the way the sources are configured')` - articles
  interleaved ynet-first while `sources` is `[geektime, ynet]`; assert
  `indexOf('## Geektime') < indexOf('## Ynet Tech')`.
- `it('gives every article a working link')`
- `it('labels a group with the display name, not the config slug')`
- `it('leaves out a source that contributed nothing')`

`describe('the summary line')`
- `it('falls back to the excerpt when there is no summary')`
- `it('omits the line entirely when there is neither')`

`describe('feed text cannot break the document')`
- `it('escapes brackets in a headline')` - title `'למה [לא] כדאי'`; assert the
  url still sits inside the link destination.
- `it('wraps a url containing parentheses')`
- `it('does not let a summary open a new block')` - summary starting `'# '`.
- `it('drops an article with no url')`

`describe('a morning with nothing in it')`
- `it('keeps the heading and says so on one line')`
- `it('never returns an empty string')`
- `it('dates itself from now when there is no brief at all')`

`describe('briefs written before per-source status existed')`
- `it('still groups them')` - a `Brief` cast without `sources`; the same shape
  the existing render tests already guard.

`describe('the dated heading')`
- `it('writes the day in long form')`
- `it('does not use an em dash')` - the one detail that silently drifts back
  the moment somebody copies the PRD's example.

`formatLongDate` uses local getters, so any test asserting an exact date string
must pick an instant that is the same calendar day in every plausible timezone -
mid-day UTC, never midnight. `tests/render.test.ts` already sets its fixtures
this way.

### `CLAUDE.md` · one line

Add `src/core/markdown.ts` to the "Shape of the code" map.

## Done when

`npm test` and `npm run typecheck` both pass, and a scratch script that calls
`briefToMarkdown` on the newest file in `data/` prints a document that matches
the contract above byte for byte - two `##` headings, Hebrew intact, every link
clickable when pasted somewhere that renders Markdown.
