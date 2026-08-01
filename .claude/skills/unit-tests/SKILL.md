---
name: unit-tests
description: Use when asked to write, add, or extend unit tests for a function in this repo, especially anything in src/core/ - parsing, ranking, dedupe, windowing, freshness, text, dates.
---

# Unit tests for DailyDash

Vitest, in `tests/<module>.test.ts`. `src/core/` is pure and takes `now: Date`
as a parameter, so tests need no mocks, no fake timers, and no network.

## Before writing a line

1. **Read the function.** All of it, including the doc comment.
2. **Read its callers** (`grep -rn '<name>' src server scripts`). What the
   caller actually passes decides which inputs are real. `renderBanner` passes
   `brief?.fetchedAt`, so `undefined` is a real input, not a hypothetical.
3. **Take inputs from real data**, not invented strings: `fixtures/*.xml` for
   feed values, `config/settings.json` for thresholds and caps, `data/*.json`
   for pipeline output. Cite the source in a comment.
4. **Name the edge cases out loud** before writing: every branch, every
   optional regex group, every guard clause, the boundary of each comparison.

## What to write

- One `describe` per behaviour, not per function. Name it after the behaviour.
- Assert on returned values (`toBe`, `toEqual`). No spies, no snapshots.
- Pass a fixed `now: Date`. Never `new Date()` in a test.
- Cover: the happy path from real data, each branch, both sides of every
  boundary plus the boundary itself, and the failure mode if there is one.

## What not to write

- Tautologies and tests of the runtime (`Date.parse` parses ISO).
- A second case that exercises the same branch as the first.
- **A test that still passes if you delete the code it targets.** Check this:
  a `GMT` case looked like it covered the zone-abbreviation branch, but the ISO
  fallback returns the same instant, so deleting the branch kept it green. Pick
  an input where the branches disagree.

## When a test fails

The implementation is wrong until proven otherwise. **Never edit the
implementation to make a test pass, and never soften an assertion to match what
the code does.** Stop, report the root cause with the failing output, and let
the human decide. A test asserting the correct value is the bug report.

If they ask for the fix, that is a separate change: fix the code, keep the
assertion, and rerun the whole suite (`npm test`, `npm run typecheck`) - the
pre-commit hook runs `npm test` and will block the commit otherwise.
