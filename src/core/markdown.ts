import type { Article, Brief } from '../types';
import { formatLongDate } from './dates';

/** What an empty morning says. */
const NOTHING = '_No stories in this brief._';

/**
 * The instant a brief belongs to.
 *
 * Falls back to `now` for a missing brief or a timestamp that does not parse,
 * so the heading always carries a date. Exported because the download filename
 * names the same day this heading shows, and the two must never disagree.
 */
export function briefStamp(brief: Brief | null, now: Date): Date {
  if (!brief) return now;
  const ms = Date.parse(brief.fetchedAt);
  return Number.isNaN(ms) ? now : new Date(ms);
}

/**
 * Feed text is untrusted input, and in a Markdown document the risk is
 * structural rather than script injection: a stray bracket silently truncates
 * a link and a stray `#` silently opens a heading. These three keep feed text
 * inside the slot it was put in.
 */
function collapse(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

function escapeLinkText(value: string): string {
  return collapse(value).replace(/[\\[\]]/g, (c) => `\\${c}`);
}

/**
 * CommonMark's angle-bracket destination form, used only when the plain form
 * would break: an unescaped parenthesis ends the destination early.
 */
function formatUrl(url: string): string {
  return /[()<>\s]/.test(url) ? `<${url}>` : url;
}

function escapeBody(value: string): string {
  return collapse(value)
    // A fence is a run of characters, and escaping only the first one leaves
    // the rest to open a code span. An unclosed fence here would swallow every
    // article after it, so this is the marker worth being thorough about.
    .replace(/^[`~]+/, (run) => run.replace(/./g, (c) => `\\${c}`))
    .replace(/^([#>+*=-])/, '\\$1')
    .replace(/^(\d+)([.)])/, '$1\\$2');
}

interface Group {
  label: string;
  articles: Article[];
}

/**
 * `brief.articles` is flat: the balance step interleaved the sources
 * round-robin for the page. A document reads better by source, so that
 * ordering is deliberately discarded here and the config order of
 * `brief.sources` is used instead. Order within a source is kept.
 */
function groupBySource(brief: Brief): Group[] {
  // An article with no url is dropped rather than emitted as a bare headline:
  // the whole point of the feature is that the links work. Nothing validates
  // what readLatestBrief parsed off disk either, so a file that lost its
  // articles produces the empty document rather than throwing.
  const articles = (brief.articles ?? []).filter((article) => article.url);
  const groups: Group[] = [];
  const covered = new Set<string>();

  for (const status of brief.sources ?? []) {
    covered.add(status.id);
    const own = articles.filter((article) => article.source === status.id);
    if (own.length > 0) groups.push({ label: labelOf(own[0]), articles: own });
  }

  // Briefs on disk from before per-source status existed have no `sources` at
  // all. A trailing first-appearance pass keeps their articles in the document.
  const trailing = new Map<string, Group>();
  for (const article of articles) {
    if (covered.has(article.source)) continue;
    const group = trailing.get(article.source);
    if (group) group.articles.push(article);
    else trailing.set(article.source, { label: labelOf(article), articles: [article] });
  }

  return [...groups, ...trailing.values()];
}

/** Same fallback renderArticle uses: briefs written before sourceName existed. */
function labelOf(article: Article): string {
  return article.sourceName || article.source;
}

function renderArticle(article: Article): string {
  const link = `- [${escapeLinkText(article.title)}](${formatUrl(article.url)})`;
  const body = escapeBody(article.summary ?? article.excerpt);
  return body ? `${link}\n  ${body}` : link;
}

/**
 * The brief as the document someone would want to receive: every article the
 * page is showing, with a working link, grouped by source and dated.
 *
 * A morning with nothing in it still gets a heading and a line saying so -
 * never an empty string. The page's own empty state names a command to run,
 * which reads as nonsense in a document sent to somebody else.
 */
export function briefToMarkdown(brief: Brief | null, now: Date): string {
  const heading = `# DailyDash - ${formatLongDate(briefStamp(brief, now))}`;
  const groups = brief ? groupBySource(brief) : [];
  if (groups.length === 0) return `${heading}\n\n${NOTHING}\n`;

  const blocks = groups.map(
    (group) => `## ${group.label}\n\n${group.articles.map(renderArticle).join('\n')}`,
  );
  return `${heading}\n\n${blocks.join('\n\n')}\n`;
}
