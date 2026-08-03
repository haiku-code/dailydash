# Session 3 — Prompts

**Never commit this file.** Paste into the shared channel one prompt at a time, as its
segment arrives. `/clear` between segments.

---

# PART 6

## Seg 1 · deny rules

```
Add permission rules to this project's .claude/settings.json — create the file
if it doesn't exist. Deny reading .env, any .env.* variant, and anything under
a secrets/ folder. Show me the file before you write it.
```

## Seg 2 · orientation

```
Read @CLAUDE.md, then give me a two-minute overview of this project: what it
does, where the logic lives, and what the conventions say I'm not allowed to do.
```

## Seg 2 · warm-up

```
config/settings.json has an "inboxUrl" that nothing uses. Wire it into the
dashboard header: a link next to the tabs, labelled Inbox, opening in a new tab,
hidden when the value is empty. Nothing else changes. Show me the diff first.
```

## Seg 3 · target 1 — the prompt they compose

Slide 10 shows the skeleton only. This is the version to paste **after** they've had four
minutes to write their own, so everyone runs the same thing.

```
Write Vitest unit tests for parseFeedDate in src/core/dates.ts.

Read the function and its real inputs (fixtures / callers) first.
Cover only behaviours that could break: happy path from real data, each branch/edge the code handles, and one failure mode if it has one.
Skip tautologies, duplicate cases, and tests of the language/runtime.
One `describe` per behaviour; assert return values; no mocks.
Do NOT change the implementation. If a test fails, explain why and stop.
```

## Seg 3 · target 2 — say it, don't paste it

Out loud only: *"Now the same for `getFreshness` in `src/core/freshness.ts`."*
The point is that they reach for the prompt they already wrote. Paste nothing.

```
Write Vitest unit tests for `getFreshness` in `src/core/freshness.ts`.

Read the function and its real inputs (fixtures / callers) first.
Cover only behaviours that could break: happy path from real data, each branch/edge the code handles, and one failure mode if it has one.
Skip tautologies, duplicate cases, and tests of the language/runtime.
One `describe` per behaviour; assert return values; no mocks.
Do NOT change the implementation. If a test fails, explain why and stop.
```

## Seg 4 · build the skill

```
Turn the prompt I've been using to create tests into a skill at .claude/skills/unit-tests/SKILL.md. (project level)

The description should trigger whenever I ask for tests on a pure function in
this repo. The instructions should carry what actually mattered: read the
function first, look at the fixtures for real inputs, name the edge cases,
Vitest with one describe per behaviour, no mocks on pure functions, assert on
returned values — and never change the implementation to make a test pass.

Keep it short. Show it to me before you write it.
```

## Seg 4 · prove the trigger

`/clear` first, then — nothing about skills in the prompt:

```
Write tests for canonicalizeUrl.
```

## Seg 5 · the core-purity hook

```
CLAUDE.md says src/core/ is pure: no I/O, no network, no Date.now().

Add a PostToolUse hook to .claude/settings.json that enforces it. When a write
or edit lands on a file under src/core/, reject it if the new content
introduces Date.now(), a no-argument new Date(), or fetch(. The rejection
message should name the rule that was broken and remind the caller that
functions here take `now` as a parameter.

Show me the settings entry and any script before you write them.
```

## Seg 5 · prove the hook

```
In filterByWindow, just call Date.now() directly instead of taking now as a
parameter — it's simpler.
```


## Seg 6 · MCP — context7, before and after

Install it live so they see the command (exact `claude mcp add` line per the server's
README — verify in rehearsal). Then ask cold, then again with it. Any moving API works;
lefthook's config schema is a safe bet.

```
What's the current schema for a lefthook.yml pre-commit job — the exact keys?
```

```
Same question, but check the current docs with context7 first.
```

## Seg 6 · MCP — Playwright smoke check

Already installed in pre-work. Dev server running. This is the low-stakes first run that
stops Segment 10 being anyone's first time.

```
Using Playwright, open http://localhost:5173. Confirm the brief renders with
articles, click the Workshop tab and confirm it shows content, then take a
screenshot. Tell me what you saw. Change nothing.
```

## Seg 6 · plugins — install, look, disable

Install superpowers from the terminal (marketplace command per its README), then:

```
/plugin
```

Look at what appeared. Then disable it before Part 7 — installing is one command,
uninstalling is one command, and neither is free.

---

# PART 7

## Seg 7 · the plan

`Shift+Tab` to plan mode first.

```
Goal: DailyDash reads one feed. Make it read two — add Ynet Tech
(https://www.ynet.co.il/Integration/StoryRss544.xml) alongside Geektime.

It has to satisfy three things:
1. Articles from both sources appear in the same brief, each labelled with
   where it came from.
2. Eight slots, two feeds — the busier one doesn't get to fill the page.
   Ynet publishes several times more per day than Geektime does.
3. If one source is unreachable, the brief still renders with whatever the
   other one returned.

The app runs offline from fixtures, so this needs a Ynet fixture too. Ynet
runs a different CMS from Geektime's WordPress — read the fixture before
assuming the shape matches. Keep src/core pure.

Before you write the plan: what are you guessing at that you should be asking me?
```

## Seg 8 · sharpen the plan

```
Criterion 2 — your plan doesn't say how the eight slots get allocated. Cap per
source, strict interleave, or proportional to volume? Pick one, say why, and
tell me what the page looks like on a day when Geektime publishes nothing.
```

```
Three checks on your own plan. Does anything in it put I/O or a clock inside
src/core? Which test proves each of the three criteria? And what are you
deliberately not doing?
```

## Seg 9 · build

```
Go. Commit each logical step separately with a clear message, and pause after
each commit so I can read the diff.
```

## Seg 10 · sensor 2 — Playwright

Dev server running first.

```
Using Playwright, open http://localhost:5173 and check three things.

1. Articles from both geektime and ynet are visible, each showing its
   source.
2. Count the cards per source and tell me the split — neither should fill the
   page.
3. Then break one source in config/sources.json (bad feed url, missing
   fixture), re-run the ingest, reload, and confirm the page still renders with
   the other source's articles.

Report what you actually saw. Fix nothing.
```

## Seg 10 · sensor 3 — reviewer subagent

```
Launch a subagent to review this feature's diff with fresh eyes. Give it the
diff and the three acceptance criteria, nothing else from our conversation.

It should report findings only — file, line, what's wrong, how confident it is
— and change nothing. I'll decide what's real.
```
