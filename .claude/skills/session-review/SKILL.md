---
name: session-review
description: Assess whether the current session has meaningful learnings worth recording, create a structured session note if confirmed, then check if anything should propagate to CLAUDE.md or other doc files.
allowed-tools: Read, Write, Edit, Glob, Bash
---

# Session Note

Review the current conversation, assess whether it contains learnings worth keeping, and create a session note if the user confirms.

---

## Step 1: Assess the Conversation

Scan the current conversation for content that is worth preserving across sessions. Look for:

- **Bugs with root causes** — not just "X was broken" but _why_, and what class of mistake caused it
- **Architectural or implementation decisions** with meaningful rationale (trade-offs considered, alternatives rejected)
- **Techniques that worked** — debugging approaches, patterns, tools, commands that made progress
- **Pitfalls to avoid** — things that wasted time, caused confusion, or backfired
- **Non-obvious constraints** — API limits, infrastructure gotchas, framework quirks discovered the hard way

**Do NOT include:**

- Routine code changes with no broader lesson (typo fix, renaming a variable)
- Things already documented in CLAUDE.md, specs, or existing session notes
- Anything that only matters in the exact context of today's task and won't generalize

After the scan, present a recommendation to the user:

```
## Session Assessment

**Why:**
[1–3 sentences on what makes this session worth recording — or why it isn't.
If recommending to create, briefly list the 2–4 key learnings you found.]

**Recommendation: [Create note / Skip]** — Create a session note? (yes / no)
```

Wait for the user's answer. If they say no, stop here.

---

## Step 2: Draft the Note

If the user confirms, extract the learnings from the conversation.

### Extraction criteria

Focus on things that could matter in a _future_ session on a _different_ task:

- **Root cause > symptom.** "the JSON helper silently dropped truncated JSON" is better than "JSON parsing failed".
- **Pattern > instance.** "Wrapping large HTML in JSON wastes tokens and causes truncation" generalizes; "the PRD call failed" does not.
- **Decision rationale.** Capture _why_ a decision was made, not just what was decided — future sessions will hit the same forks.
- **Quantified wins.** If there are before/after numbers (time, cost, API calls), include them — they anchor the importance of the lesson.

### Conciseness rules (default — don't write long notes)

Session notes are scanned quickly, not read end-to-end. Every line must earn its place.

- **Each issue: ≤5 lines total.** 1–2 sentences describing what broke + root cause, 1 line `**Fix:**`, 1 line `**Lesson:**`. No narrative, no recap of debugging steps.
- **Lessons are one sentence.** If it needs two, the second is the constraint or exception, not a second lesson.
- **Decisions table cells: single line each.** Rationale is _why_, not _how_. Omit tradeoffs already obvious from the decision.
- **Cut these unless load-bearing:** adjectives ("critical", "important"), adverbs ("essentially", "basically"), hedges ("it seems that"), throat-clearing ("We observed that…"), re-statement of the problem inside the fix/lesson.
- **Don't narrate the session.** The reader doesn't need to know what was tried first, or the order things were discovered. Ship the conclusion.
- **Don't pad sections.** "Techniques That Worked" and "Numbers" exist only when they carry novel value. No entries = omit the heading.
- **Target length: 60–150 lines total** for a medium session. If the draft is longer, cut — most extra length is narrative, not signal.

### Note structure

Use this structure. Omit sections that have nothing worth saying — don't pad.

```markdown
# Session: [Concise title describing what the session was about]

**Date:** YYYY-MM-DD
**Goal:** [One sentence.]

## What Broke and Why

### [Issue title]

[1–2 sentences: symptom + root cause. No debugging narrative.]

**Fix:** [One line.]
**Lesson:** [One sentence — generalizable takeaway.]

[Repeat for each meaningful issue. No `---` separators — headings separate.]

## Decisions Made

| Decision           | Rationale                                         |
| ------------------ | ------------------------------------------------- |
| [What was decided] | [Why — the trade-off or constraint that drove it] |

## Techniques That Worked

[Optional — skip unless there's a non-obvious reusable technique. One line each.]

- **[Technique]:** [What + when.]

## Numbers

[Optional — skip unless before/after metrics materially change the lesson.]

| Metric | Before | After |
| ------ | ------ | ----- |
```

### Pruning pass (run before showing the user)

After drafting, re-read and cut:

1. Any sentence that restates what's already in the heading.
2. Any adjective/adverb that isn't load-bearing.
3. Any debugging-journey narration ("I first tried…", "initially we thought…").
4. Any fix/lesson that runs more than one sentence — split or delete.
5. Decisions table rows where rationale is already obvious from the decision.
6. Section headings with zero surviving entries.

If the draft is over ~150 lines, a second pass is almost always warranted.

---

## Step 3: Confirm Filename

Determine the filename:

- Format: `YYYY-MM-DD-<slug>.md`
- Use today's date (check `date +%Y-%m-%d` if unsure)
- Slug: 3–5 words from the session title, kebab-case

Example: `2026-04-11-auth-refactor-debugging.md`

Check if a file with that name already exists:

```bash
ls docs/session-notes/ 2>/dev/null
```

If the directory doesn't exist yet, you'll create it in Step 4. If a file with the same date exists, add a short disambiguating suffix (e.g., `-2`).

Once you have the filename, go straight to Step 4 and write the file. **Do NOT show the draft and wait for a second approval.** The user's "yes" in Step 1 is the go-ahead to create the note — re-confirming the draft before saving is redundant and unwanted. Write first, then invite edits.

---

## Step 4: Write the File

Write the file immediately — the user's "yes" in Step 1 is the go-ahead. **Do not ask again whether to create it, and do not ask permission to write it.** Creating it is not a new decision that needs its own confirmation.

Path: `docs/session-notes/<filename>.md` (relative to the current repo root; create the directory if it doesn't exist).

After the file is written, confirm it, show the path, and only then ask whether it looks right or needs edits:

```
Saved to docs/session-notes/YYYY-MM-DD-slug.md

Is everything good, or should I edit anything?
```

If the user asks for edits, apply them to the existing file with Edit (don't recreate it).

---

## Step 5: Check for Propagation

After the note is saved, check whether any of the learnings should update other files.

Read the relevant files before proposing anything:

```bash
# Always read these (if they exist)
CLAUDE.md
# Read others only if a specific learning seems relevant to them
README.md, other docs in docs/ (specs, runbooks, todo lists), etc.
```

### Propagation rules

Evaluate each learning from the note against these criteria:

**CLAUDE.md** — Strict. Only add if ALL of these are true:

- It is a convention, constraint, or rule that applies to _every future session_ on this codebase
- It changes how Claude should behave (not just interesting background)
- It is not already covered (read the file before deciding)
- It fits in one or two lines — CLAUDE.md must stay scannable

  Good candidates: a new mandatory pattern (a helper that must always be used), a hard constraint (like "never wrap large HTML in JSON"), a new env var or command worth knowing about.

  Bad candidates: one-off fixes, project history, things only relevant to a specific feature, anything that reads like a log entry.

**README.md** — Very strict. Only update if:

- It affects how someone sets up or runs the project (install step, env var, required service)
- The existing README is demonstrably wrong or missing something a new developer would trip over

**Other doc files** (anything under `docs/`, spec files, etc.) — More permissive. Update if:

- The session produced a decision that directly contradicts or extends what the doc says
- There's a natural home for the learning in an existing doc

**Session notes only** — Most learnings belong only in the session note. Default to this unless the criteria above clearly apply.

### Present the proposal

After reading the relevant files, show the user a propagation plan:

```
## Propagation Check

| File | Change | Reason |
|------|--------|--------|
| CLAUDE.md | Add constraint: "Never wrap large HTML inside JSON — use separate calls." | Hard constraint, applies every time we touch generation |
| docs/some-doc.md | No change | Nothing from this session affects it |
| README.md | No change | Not setup-relevant |

Apply these changes? (yes / no / edit)
```

If nothing warrants propagation, say so clearly:

```
## Propagation Check

Nothing from this session needs to go into CLAUDE.md or other docs — the learnings are specific enough to live in the session note only.
```

Wait for user confirmation before making any edits. Apply approved changes using Edit (not Write) to preserve existing content.
