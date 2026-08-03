# From Play to Process

Session 3. Last time you drove the agent by hand. Today you build the machinery that
holds the line for you, then work inside it.

Prompts are in the shared channel. This page is what to remember afterwards.

## Part 6 — build your guardrails

### 1 · The .claude folder

Added deny rules to project settings and turned on the sandbox.

- Four scopes, narrowest wins: `~/.claude/` you · `.claude/` the team's, committed ·
  `.claude/settings.local.json` yours, gitignored · managed settings, your org
- Rules are `allow` / `ask` / `deny` — **deny always wins**, from any scope
- Day one in any repo: deny `.env`, secrets, and big folders that aren't code
- `/sandbox` is an OS fence around shell commands. Permissions decide *whether* a
  command runs; the sandbox decides *what it can touch*

### 2 · The repo

Set your own interests, got an overview from the agent, wired the inbox link.

- `config/settings.json` is yours — interests, window, how many slots
- `src/core/` is pure: no network, no files, no clock. `now` comes in as a parameter
- CLAUDE.md shipped with the repo. Extend it; don't regenerate it

### 3 · Tests from a prompt

Wrote a prompt for unit tests, ran it on two pure functions, read what came back.

- Name the file, name the cases, name the shape. Cases you don't name won't exist
- Look at real inputs — fixtures, logs — before deciding what to cover
- Always include: **do not change the implementation; if a test fails, tell me why and
  stop.** Otherwise a failure quietly becomes a pass and you learn nothing
- Run the tests yourself. Its word is not evidence

### 4 · The skill

Turned that prompt into `.claude/skills/unit-tests/SKILL.md`, then watched it fire on
its own.

- A skill is a name, a **description**, and instructions
- The description is the trigger — the only part read when deciding if it applies
- Fires when it recognises the need, or by name when you force it
- A skill is a prompt you stopped rewriting. Typed it three times? That's the signal
- Plugins bundle skills, agents and MCP servers into one install — but every always-on
  instruction costs context in every session. Install deliberately

### 5 · Two gates

Found the git gate that had been running all morning, then built the one git can't.

- **Git hooks** (lefthook) fire on commits — for you and the agent alike. Right tool for
  "tests must pass"
- **Claude Code hooks** fire on tool calls — `PreToolUse`, `PostToolUse`, `Stop`. They
  see an edit before it lands. A hook can refuse an action and tell the agent why
- Pick by what you're guarding: git-level for git things, agent-level for agent things
- **Don't ask the model to always behave — make misbehaviour impossible.** A convention
  in a file is a request. A gate is a guarantee

## Part 7 — the contract loop

### 6 · Plan mode and MCP

Switched into plan mode; asked the same question with and without live docs.

- `Shift+Tab` → plan: it explores and proposes, and **cannot edit**
- An MCP server is a set of tools you choose to hand the agent. Nothing more
- Every server is more reach, and everything it returns is text from outside your
  control. Connect deliberately

### 7 · Plan it

Gave the agent a goal and three acceptance criteria, and got a plan back before any file
changed.

- Criteria first, before the agent speaks. That list is the contract
- Give the goal and what you've already decided — leave open the part you haven't
- Ask once: *what are you guessing at that you should be asking me?*

### 8 · Sharpen it

Read the plan against the criteria and made it commit to the decision it had skipped.

- Check the plan against **your** criteria, not its own summary
- A new feature creates decisions — make the plan state them
- "What are you deliberately not doing?" is the highest-yield question
- Arguing with a plan costs minutes. Arguing with a diff costs an afternoon

### 9 · Build it

Approved the plan and read every diff. The skill wrote the tests; the gates held.

### 10 · Validate

Three instruments, because each is blind to what the others see.

- **tests** — the units behave
- **the browser** — the page actually works
- **fresh eyes** — a subagent with none of your context, reviewing the diff
- A subagent's missing context is the value *and* the caveat. Findings are proposals,
  not verdicts — you have the context, so you decide
- **Delegation without verification is abdication**

### When it goes sideways

Three causes, three different fixes: **prompt** (under-specified or leading), **context**
(missing, stale, poisoned), **capability** (beyond it right now). Guessing wrong wastes
the session. When it's the context, restart beats repair.

## Take it home

You're leaving with files, not notes:

- `.claude/settings.json` — your deny rules and your hook
- `.claude/skills/` — the skill you built
- `lefthook.yml` — the commit gate

Start with the deny rules and the commit gate. Ten minutes, and they work on every
project you own.
