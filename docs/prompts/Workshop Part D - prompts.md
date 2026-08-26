# Session 4 — Prompts

**Never commit this file.** Paste into the group one prompt at a time, as its segment
arrives. The PRD is the one document that *does* live in the repo.

---

# PART 8

## Seg 1 · the technical plan

`Shift+Tab` into plan mode first.

```
Read @docs/PRD-share-brief.md.

Write me a technical plan for it. Name the files that change and what changes
in each one. No code.

When I approve, your first action is to write the plan to
docs/plan-share-brief.md.

Before you plan: what are you guessing at that you should be asking me?
```

## Seg 2 · the three tasks

```
Split that plan into three task files: docs/tasks/1-markdown.md,
docs/tasks/2-copy.md, docs/tasks/3-download.md — one per numbered section of
the PRD.

Each file gets three things and nothing else:

- Background — why this exists, two lines.
- Goal — what done looks like.
- How — the files that change, and what changes in each.

Then one closing line: how I'll know it's done.

Each task must stand on its own: assume whoever picks it up has read that file
and the repo, and nothing else. If a task can't start until another is
finished, say so at the top.
```

---

## Seg 3 · what's already here

```
What skills do you have available in this repo? List them, one line each on
what it's for.
```

## Seg 3 · branch

```
Create a branch for task 1.
```

## Seg 3 · implement task 1

```
Implement @docs/tasks/1-markdown.md, following the conventions in CLAUDE.md.

Don't write tests yet — that's the next step.

When you're done, stop and show me the diff.
```

> **Watch for the date.** The export is dated. If it reaches for the current clock instead
> of the brief's own `fetchedAt`, the purity hook refuses the edit. Say it out loud when it
> happens.

## Seg 3 · tests — in this session

Deliberately short. Their `unit-tests` skill should fire on its own.

```
Now write the unit tests for it.
```

## Seg 3 · review — in a subagent

Slide 11 goes up here. `/context` before and after.

```
Launch a subagent to code-review this diff with fresh eyes. Give it the diff
and docs/tasks/1-markdown.md, nothing else from our conversation.

Findings only — file, line, what's wrong, how confident it is. It changes
nothing.
```

## Seg 3 · the gap — build `commit-message`

```
Read the last 20 commit messages in this repo with git log.

Work out the convention actually in use — the prefixes, the scopes, how the
subject line is phrased — and write it as a skill at
.claude/skills/commit-message/SKILL.md.

The description should trigger whenever I'm about to commit in this repo.

Don't invent rules the log doesn't show. Keep it short, and show it to me
before you write it.
```

## Seg 3 · commit

Short on purpose — the skill they just wrote should fire.

```
Commit this.
```

---

# PART 9

## Seg 4 · build `implement-task`

**Have the argument first** — should tests be delegated too? Let the room answer, then
paste. The prompt below assumes they said yes.

```
I just did five things in order for task 1: created a branch, implemented it,
wrote tests, ran a code review in a subagent, and committed.

Turn that into a skill at .claude/skills/implement-task/SKILL.md that takes a
task file and does all five.

Two things it has to get right:
- Implementation runs in the main session. Tests and code review run in
  subagents.
- It uses the skills that already exist rather than restating what they do.

Steps go in the skill; the repo's own rules stay in CLAUDE.md — don't
duplicate them.

Keep it short, and show it to me before you write it.
```

## Seg 5 · task 2 — the proof

`/clear` first. Then one line, with no mention of the skill:

```
Implement docs/tasks/2-copy.md.
```

Fallback if it doesn't fire — and if you need this, the description is the thing to fix:

```
Use the implement-task skill on docs/tasks/2-copy.md.
```

**Acceptance test:** everyone pastes their Markdown into the group. Not a prompt — the
room does it together, and the links either survived or they didn't.

Anyone with time to spare:

```
Implement docs/tasks/3-download.md.
```

---

## Seg 6 · tip 1 — `session-notes`, live

Your own skill, run on today's session, on the projector. Read out what it proposes to
change in CLAUDE.md and in the skills. Sixty seconds — don't accept the changes in the
room.
