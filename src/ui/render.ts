import type { Article, Brief } from '../types';
import { formatFeedTime } from '../core/dates';
import { getFreshness } from '../core/freshness';

export interface ViewSettings {
  freshnessThresholdHours: number;
  inboxUrl: string;
  interests: string[];
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Chrome stays English throughout; only article cards are Hebrew. */
function greeting(now: Date): string {
  const hour = now.getHours();
  if (hour < 5) return 'Still up?';
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

const HEBREW = /\p{Script=Hebrew}/u;

function renderArticle(article: Article, now: Date, index: number): string {
  // One feed gives every article bilingual categories, authored as adjacent
  // Hebrew/English pairs for one concept (e.g. "בינה מלאכותית", "ai"); another
  // gives Hebrew only. Preferring Hebrew tags, and falling back to the rest
  // only when there are too few, keeps one form per concept on the first kind
  // without discarding half the tags on the second. The earlier rule here took
  // every other tag, which relied on the pairing and quietly dropped tags from
  // any feed that does not pair them.
  const hebrew = article.tags.filter((tag) => HEBREW.test(tag));
  const rest = article.tags.filter((tag) => !HEBREW.test(tag));
  const tags = [...hebrew, ...rest]
    .slice(0, 3)
    .map((tag) => `<span class="tag">${escapeHtml(tag)}</span>`)
    .join('');

  // sourceName is required on new briefs, but data/ holds files written before
  // it existed. Falling back to the id keeps an old brief readable.
  const sourceLabel = article.sourceName || article.source;

  return `
    <article class="card" style="--i:${index}">
      <header>
        <a class="title" href="${escapeHtml(article.url)}" target="_blank" rel="noopener noreferrer">
          ${escapeHtml(article.title)}
        </a>
        <div class="meta" dir="ltr">
          <span class="source" dir="auto">${escapeHtml(sourceLabel)}</span>
          <span class="dot">·</span>
          <time datetime="${escapeHtml(article.publishedAt)}">${escapeHtml(formatFeedTime(article.publishedAt, now))}</time>
        </div>
      </header>
      <p class="summary">${escapeHtml(article.summary ?? article.excerpt)}</p>
      <footer>${tags}</footer>
    </article>`;
}

export function renderBanner(brief: Brief | null, now: Date, settings: ViewSettings): string {
  const { state, ageHours } = getFreshness(brief?.fetchedAt, now, settings.freshnessThresholdHours);

  if (state === 'fresh') return '';
  const message =
    state === 'empty'
      ? 'No brief yet.'
      : `Your brief is ${ageHours}h old.`;

  return `
    <div class="banner" role="status">
      <span>${escapeHtml(message)}</span>
      <button id="refresh" type="button">Refresh now</button>
    </div>`;
}

/**
 * Say so when a feed did not answer.
 *
 * Without this the page is indistinguishable from a slow news day, and the one
 * thing you cannot work out from a short brief is whether it is short because
 * little happened or because half the sources never replied.
 */
export function renderSourceNote(brief: Brief | null): string {
  // Briefs written before per-source status existed have no sources array.
  const sources = brief?.sources ?? [];
  const down = sources.filter((source) => !source.ok);
  if (down.length === 0) return '';

  const names = down.map((source) => source.name || source.id).join(', ');
  const subject = down.length === 1 ? 'That feed' : 'Those feeds';
  const message = sources.some((source) => source.ok)
    ? `Built without ${names}. ${subject} did not answer.`
    : `No source answered. Nothing to show until one does.`;

  return `<p class="source-note" role="status" dir="auto">${escapeHtml(message)}</p>`;
}

function renderInterests(interests: string[]): string {
  // Each interest is wrapped in <bdi> rather than joined into one string. The list
  // mixes Hebrew and English, and a single dir="auto" span picks its direction from
  // the first strong character, which drags the whole line one way and strands the
  // other script at the wrong end. <bdi> isolates each item so every one reads in
  // its own direction while the list stays in the LTR chrome order.
  const summary = interests.length
    ? interests.map((interest) => `<bdi>${escapeHtml(interest)}</bdi>`).join(', ')
    : 'nothing yet';
  const chips = interests
    .map(
      (interest) => `
      <span class="chip" dir="auto">${escapeHtml(interest)}<button type="button"
        data-action="remove-interest" data-interest="${escapeHtml(interest)}"
        aria-label="Remove ${escapeHtml(interest)}">&times;</button></span>`,
    )
    .join('');

  return `
    <section class="ranked-by">
      <button class="ranked-by-toggle" data-action="toggle-interests" type="button">
        ranked by: <span>${summary}</span> <span aria-hidden="true">&#9881;</span>
      </button>
      <div class="interests-editor" hidden>
        <div class="chips">${chips}</div>
        <form data-action="add-interest">
          <input type="text" name="interest" dir="auto" placeholder="add an interest" maxlength="40" />
          <button type="submit">Add</button>
        </form>
        <p class="interests-hint">Saving rebuilds the brief.</p>
      </div>
    </section>`;
}

export function renderBrief(brief: Brief | null, now: Date, settings: ViewSettings): string {
  const inbox = settings.inboxUrl
    ? `<a class="inbox" href="${escapeHtml(settings.inboxUrl)}" target="_blank" rel="noopener noreferrer">Inbox</a>`
    : '';

  const articles = brief?.articles ?? [];
  const body = articles.length
    ? articles.map((article, i) => renderArticle(article, now, i)).join('')
    : `<p class="empty">Nothing to show. Run <code>npm run ingest</code> or hit refresh.</p>`;

  const count = articles.length;
  const stories = count === 1 ? '1 story' : `${count} stories`;

  return `
    <header class="topbar">
      <h1>DailyDash</h1>
      <nav>
        <button class="tab is-active" data-tab="brief" type="button">Brief</button>
        <button class="tab" data-tab="workshop" type="button">Workshop</button>
        ${inbox}
        <button class="theme-toggle" data-action="toggle-theme" type="button"
          aria-label="Switch theme" title="Switch theme"></button>
      </nav>
    </header>
    <div class="greeting">
      <strong>${escapeHtml(greeting(now))}</strong>
      <span>${escapeHtml(stories)}</span>
    </div>
    ${renderSourceNote(brief)}
    ${renderInterests(settings.interests)}
    ${renderBanner(brief, now, settings)}
    <main id="panel-brief" class="panel" dir="rtl" lang="he">${body}</main>
    <main id="panel-workshop" class="panel" dir="ltr" lang="en" hidden></main>`;
}
