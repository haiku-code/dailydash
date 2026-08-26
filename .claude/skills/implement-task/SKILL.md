---
name: implement-task
description: Use when asked to implement a task file from docs/tasks/ end to end - branch, code, tests, review, commit.
---

# Implement one task file

Takes a task file (`docs/tasks/<n>-<name>.md`). Read it first, all of it,
including the "Done when" section.

## 1. Branch

`git checkout -b feat/<short-name>` off the current branch, named after what
the task builds.

## 2. Implement - in this session

Write the code the task specifies and nothing more. No tests yet: they are
written against the contract in the task file, not against the code you just
wrote, and that is easier to hold when they are a separate step.

Run `npm run typecheck` and show the diff before moving on.

## 3. Tests - in a subagent

Dispatch one subagent with the `unit-tests` skill, the task file path, and the
list of cases the task names. It writes the tests, runs `npm test`, and reports
back. Do not paste the implementation into the prompt - it reads the file.

If a test fails, the subagent reports it rather than fixing it. Decide here
whether the test or the code is wrong.

## 4. Review - in a subagent

Dispatch the `code-review` skill in a subagent over the working tree.

Findings come back as a list, not as instructions. Judge each one: say which
you accept, which you reject and why - a task file that specified the behaviour
under review outranks the reviewer. Fix what you accept, and add a test for
each fix.

## 5. Commit

Subject line plus a short body saying why. Commit unrelated files separately.
Push only if asked.
