# Task 2 · Copy it

**Blocked on task 1.** This task calls `briefToMarkdown` from
`src/core/markdown.ts`, which task 1 creates. Do not start until that file
exists and its tests pass.

## Background

DailyDash renders the morning brief on one page and there is no way to pass it
on, so people send screenshots and screenshots have no working links.

Task 1 turned the brief into Markdown text. This task puts that text on the
clipboard in one click.

## Goal

A **Copy** control in the page header. One click puts the whole brief on the
clipboard as Markdown and says so visibly. If the browser refuses, it says that
instead - the one outcome that must never happen is the user walking away
believing it worked when it did not.

The control is present on every morning, including one with no articles.

## How

The brief is already in the browser. `src/ui/main.ts` holds the last successful
`/api/brief` response in a module-scope `current: BriefResponse | null`, set on
every render. So this is entirely client-side: no new API route, no new
dependency. The project has one runtime dependency and hand-rolls everything
else - use `navigator.clipboard` directly.

Two conventions this UI follows, both worth matching rather than working around:

- `src/ui/render.ts` exports pure functions returning HTML strings; `main.ts`
  owns all state and events. A repaint replaces `#app.innerHTML` wholesale, so
  every listener is **delegated** - one `click` listener bound once at module
  scope, dispatching on `data-action="..."`. Never `addEventListener` on an
  element; it would go stale on the next repaint.
- The page chrome is English and LTR. Only `#panel-brief` and the cards inside
  it are Hebrew and RTL. This button is chrome.

### `src/ui/render.ts` · one button in the header

In `renderBrief`, inside `.topbar > nav`, before the theme toggle:

```html
<button class="share" data-action="copy-markdown" type="button" title="Copy as Markdown">Copy</button>
```

Rendered unconditionally. Note that the existing `Refresh now` button is *not*
in this header - it lives inside `renderBanner`, which returns `''` when the
brief is fresh, so it is invisible on a normal morning. Do not follow that
pattern here, and do not use an `id` the way `#refresh` does; `data-action` is
the convention every other control in this file uses.

### `src/ui/main.ts` · wiring

Import `briefToMarkdown` from `../core/markdown`. This is allowed: CLAUDE.md
bars `src/ui/` from importing `src/pipeline.ts`, `src/store/` and
`src/sources/`, but not `src/core/` - `render.ts` already imports from it.

Three additions, placed after the existing `refresh()` function:

- `function flash(button: HTMLButtonElement, message: string, ms: number): void`
  - remember `textContent`, set `message`, restore on a `setTimeout`. There is
  no toast or status component anywhere in this UI; the only precedent for
  transient feedback is `refresh()` swapping its own button label, and this
  extracts that. Rewrite `refresh()`'s failure branch to call it, so there is
  one mechanism rather than two copies of the same `setTimeout`.
- `function currentMarkdown(): string | null` - `null` when `current` is unset,
  otherwise `briefToMarkdown(current.brief, systemNow())`. `systemNow` is
  already imported from `../clock`, the only place in the app that reads the
  wall clock. Exporting the whole of `current.brief` is correct even when the
  Workshop tab is open: the brief is the brief.
- `async function copyMarkdown(button: HTMLButtonElement): Promise<void>` -
  return early if `currentMarkdown()` is null. Then, inside try/catch:
  `await navigator.clipboard.writeText(text)`, and on success
  `flash(button, 'Copied', 2000)`. On failure, `console.error(error)` then
  `flash(button, 'Copy failed', 2500)`.

  Guard the API itself, not just the promise: reach it as
  `navigator.clipboard?.writeText`, because outside a secure context
  `navigator.clipboard` is `undefined` and a bare call throws a `TypeError`
  rather than rejecting. Both routes must land in the same failure branch.
  `localhost` counts as a secure context, so the dev server is fine.

One branch in the delegated click listener, alongside the other `data-action`
branches and above the `.tab` branch, in the `closest` + early-`return` shape
the file already uses:

```ts
const copyButton = target.closest<HTMLButtonElement>('[data-action="copy-markdown"]');
if (copyButton) { void copyMarkdown(copyButton); return; }
```

### `src/ui/styles.css`

All CSS is in this one file, and its own header comment states that nothing
below the token blocks hardcodes a hex or an rgba - take every colour from the
existing `var(--*)` tokens.

Add `.share` to two existing selector lists so the button inherits the quiet
header pill look rather than the banner's accent CTA style:

- `.tab, .inbox, .theme-toggle` - the base pill.
- `.tab:hover, .inbox:hover, .theme-toggle:hover` - the hover state. Easy to
  miss, and without it this is the only dead-feeling control in the nav.

Then one new rule, next to the `.theme-toggle` padding override that already
sets the precedent for per-control tweaks in that group:

```css
/* Copy swaps its label to report the outcome ("Copied", "Copy failed").
 * Reserving the width keeps the swap from shoving the theme toggle sideways
 * mid-click. */
.share {
  min-width: 4.5rem;
}
```

### `tests/render.test.ts` · one added block

Tests run under `environment: 'node'` - no jsdom, no `@testing-library`. The
existing tests treat `renderBrief` as a string-returning function and assert
with `toContain`. Do the same; the click wiring itself is not unit-tested here,
consistent with the rest of the repo.

`describe('sharing the brief')`
- `it('puts a copy control in the header')` - assert the html contains
  `data-action="copy-markdown"`.
- `it('offers it even on a morning with no articles')` -
  `brief({ articles: [] })`, same assertion. This is the regression that
  matters: the control must not end up conditional the way `#refresh` is.

## Done when

`npm test` and `npm run typecheck` pass; and with `npm run dev` running,
clicking **Copy** flips the label to `Copied` and back, and pasting into a
Markdown editor gives the whole brief with every link working. Then run
`npm run ingest -- --now=2027-01-01T00:00:00Z` to force an empty brief and
confirm the button is still there and still copies the honest one-line
document. Finally, paste
`navigator.clipboard.writeText = () => Promise.reject(new Error('nope'))` into
the DevTools console and confirm the button reads `Copy failed` rather than
reporting success.
