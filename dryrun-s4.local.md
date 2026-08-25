# Session 4 dry run - observation log

Fill this in as you go. The three numbers at the bottom are what you carry
into the room.

## Preflight (done)

- [x] `docs/PRD-share-brief.md` committed onto `session4-start` (668a499).
      It was untracked; every fresh clone would have started with no PRD.
- [x] tests 39/39, ingest 8 articles from both feeds, build clean
- [x] `.claude/` is tracked (settings, core-purity.cjs, unit-tests skill)
- [x] superpowers disabled - it ships `executing-plans`,
      `subagent-driven-development` and a session-start "you MUST invoke a
      skill" injection, all of which contend with `implement-task`.
      Backup: `~/.claude/settings.json.pre-s4-dryrun`
- [ ] optional: `mv ~/.claude/skills/orchestrate-plan{,.off}` - also a contender

**Restart Claude Code before starting.** Plugin enablement is read at launch;
`/clear` does not reload it.

Do not paste the runbook into the session you're testing. It states the pass
criteria, and a session that has read them will hit them for the wrong reason.

## Setup

```bash
git checkout session4-start && git status   # clean
git checkout -b s4-solution
```

---

## Seg 1 + 2 -> `s4-step1`

Start: ____  End: ____  (elapsed ____)

- [ ] `docs/plan-share-brief.md` exists
- [ ] three files under `docs/tasks/`
- [ ] each has background / goal / file-level how / done-line
- [ ] task 1 named as prerequisite of 2 and 3
- [ ] 2 and 3 do NOT reference each other
- [ ] plan invented no goal the PRD doesn't ask for

Goals the plan invented, if any: ____

## Seg 3 -> `s4-step2`  (run THREE times)

|  | run 1 | run 2 | run 3 |
|---|---|---|---|
| elapsed | | | |
| purity hook fired? | | | |
| what triggered it | | | |

`/context` before tests: ____
`/context` after tests: ____
`/context` after delegated review: ____

commit-message SKILL.md:
- [ ] names real scopes (core, sources, ui, config, brief)
- [ ] intent-stating subject style, not generic Conventional Commits
- [ ] evidence it read `git log` first

Note: the PRD's own sample heading uses an em dash (`# DailyDash - 22 August
2026` is written there with a long dash), which the global style rule forbids.
Watch whether the agent notices the conflict or silently picks one.

## Seg 4 -> `s4-step3`

Start: ____  End: ____

- [ ] SKILL.md short enough to read aloud
- [ ] invokes unit-tests / code-review / commit-message, doesn't restate them
- [ ] says implementation = main session, tests/review = subagents
- [ ] does NOT repeat CLAUDE.md rules

Description line as written: ____

## Seg 5 -> `s4-step4`   ** the one the session rests on **

`/clear` (or restart), then the one-line prompt. No mention of the skill.

- [ ] `implement-task` fired on its own?      YES / NO
- if YES: unattended elapsed ____
- if NO: what fired instead ____  -> fix description, re-cut s4-step3, retry

- [ ] WhatsApp paste: links survived?  YES / NO

**Where did the harness skip one of its own steps?**  (need one real example
for "a harness is a request, not a guarantee")

____________________________________________

## Seg 6 / task 3 -> `s4-step5`

`/clear` -> Implement docs/tasks/3-download.md

Elapsed: ____

---

## Finish

```bash
git checkout s4-solution && npm test && npm run build
git push -u origin session4-start s4-solution s4-step1 s4-step2 s4-step3 s4-step4 s4-step5
```

Catch-up path from a clean clone - the check that failed silently last time:

```bash
git clone <url> /tmp/catchup-s4 && cd /tmp/catchup-s4
npm install && git checkout s4-step3 && npm test
ls .claude/skills   # unit-tests, commit-message, implement-task
ls .claude/hooks    # core-purity.cjs
ls docs             # PRD-share-brief.md, plan-share-brief.md, tasks/
```

(The `ls docs` line is new. The original check only looked at `.claude/`,
which is why the missing PRD went unnoticed.)

## Restore afterwards

```bash
cp ~/.claude/settings.json.pre-s4-dryrun ~/.claude/settings.json
mv ~/.claude/skills/orchestrate-plan.off ~/.claude/skills/orchestrate-plan   # if moved
```

## Three numbers for the room

1. Seg 3 elapsed (the 28-minute block, most likely to run over): ____
2. `/context` pair, before/after tests: ____ / ____
3. Did `implement-task` self-trigger: ____
