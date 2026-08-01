import { systemNow, fixedClock } from '../src/clock';
import { buildBrief, makeSummarizer } from '../src/pipeline';
import { writeBrief } from '../src/store/daily';

/**
 * Build today's brief and write it to data/.
 *
 *   npm run ingest
 *   npm run ingest -- --live
 *   npm run ingest -- --summarizer=cli
 *   npm run ingest -- --now=2026-08-01T06:00:00Z
 */
function arg(name: string): string | undefined {
  const hit = process.argv.slice(2).find((a) => a.startsWith(`--${name}=`));
  return hit?.slice(name.length + 3);
}

function flag(name: string): boolean {
  return process.argv.slice(2).includes(`--${name}`);
}

async function main(): Promise<void> {
  const nowArg = arg('now');
  const now = nowArg ? fixedClock(nowArg)() : systemNow();
  const live = flag('live');
  const summarizerKind = arg('summarizer') ?? 'extractive';

  console.log(`[ingest] now=${now.toISOString()} live=${live} summarizer=${summarizerKind}`);

  const brief = await buildBrief({
    now,
    live,
    summarizer: makeSummarizer(summarizerKind),
    onProgress: (message) => console.log(`[ingest] ${message}`),
  });

  const file = await writeBrief(brief, now);
  console.log(`[ingest] wrote ${brief.articles.length} articles to ${file}`);
}

main().catch((error: unknown) => {
  console.error(`[ingest] failed: ${(error as Error).message}`);
  process.exitCode = 1;
});
