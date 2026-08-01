#!/usr/bin/env node
// PostToolUse guard for the src/core/ purity rule in CLAUDE.md.
// Reads the hook payload on stdin, inspects the file that was just written,
// and blocks when a clock read or a network call appears in src/core/.
const fs = require('fs');
const path = require('path');

const RULES = [
  { name: 'Date.now()', re: /\bDate\.now\s*\(/g },
  { name: 'no-argument new Date()', re: /\bnew\s+Date\s*\(\s*\)/g },
  { name: 'fetch(', re: /\bfetch\s*\(/g },
];

// Comments are the realistic false positive here: a doc comment that quotes the
// rule is not a violation of it. Strings are left alone.
function stripComments(src) {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
    .replace(/\/\/[^\n]*/g, '');
}

let payload;
try {
  payload = JSON.parse(fs.readFileSync(0, 'utf8'));
} catch {
  process.exit(0); // Malformed payload: never block on our own failure.
}

const filePath =
  payload?.tool_input?.file_path ?? payload?.tool_response?.filePath;
if (!filePath) process.exit(0);

const root = process.env.CLAUDE_PROJECT_DIR || process.cwd();
const abs = path.resolve(root, filePath);
const rel = path.relative(root, abs);
if (!rel.startsWith(`src${path.sep}core${path.sep}`)) process.exit(0);

let source;
try {
  source = fs.readFileSync(abs, 'utf8');
} catch {
  process.exit(0); // File moved or deleted; nothing to check.
}

const code = stripComments(source);
const lines = code.split('\n');
const hits = [];
for (const rule of RULES) {
  lines.forEach((line, i) => {
    rule.re.lastIndex = 0;
    if (rule.re.test(line)) hits.push(`${rel}:${i + 1}  ${rule.name}`);
  });
}
if (hits.length === 0) process.exit(0);

const reason = [
  `src/core/ purity rule violated (CLAUDE.md: "src/core/ is pure. No I/O, no network, no Date.now()").`,
  '',
  ...hits.map((h) => `  - ${h}`),
  '',
  'Functions in src/core/ that need the current time take `now: Date` as a',
  'parameter - they never read the clock themselves. src/clock.ts is the only',
  'place that reads the wall clock, and network access belongs in src/sources/.',
  'Revert this change and thread `now` (or the fetched data) in from the caller.',
].join('\n');

process.stdout.write(
  JSON.stringify({
    decision: 'block',
    reason,
    systemMessage: `Blocked: ${hits.length} src/core purity violation(s)`,
  })
);
