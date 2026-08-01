import type { Article, Brief } from '../types';
import { relativeTime } from '../core/dates';
import { getFreshness } from '../core/freshness';

export interface ViewSettings {
  freshnessThresholdHours: number;
  inboxUrl: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderArticle(article: Article, now: Date): string {
  const tags = article.tags
    .slice(0, 3)
    .map((tag) => `<span class="tag">${escapeHtml(tag)}</span>`)
    .join('');

  return `
    <article class="card">
      <header>
        <a class="title" href="${escapeHtml(article.url)}" target="_blank" rel="noopener noreferrer">
          ${escapeHtml(article.title)}
        </a>
        <div class="meta">
          <span class="source">${escapeHtml(article.source)}</span>
          <span class="dot">·</span>
          <time datetime="${escapeHtml(article.publishedAt)}">${escapeHtml(relativeTime(article.publishedAt, now))}</time>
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

export function renderBrief(brief: Brief | null, now: Date, settings: ViewSettings): string {
  const inbox = settings.inboxUrl
    ? `<a class="inbox" href="${escapeHtml(settings.inboxUrl)}" target="_blank" rel="noopener noreferrer">Inbox</a>`
    : '';

  const articles = brief?.articles ?? [];
  const body = articles.length
    ? articles.map((article) => renderArticle(article, now)).join('')
    : `<p class="empty">Nothing to show. Run <code>npm run ingest</code> or hit refresh.</p>`;

  return `
    <header class="topbar">
      <h1>DailyDash</h1>
      <nav>
        <button class="tab is-active" data-tab="brief" type="button">Brief</button>
        <button class="tab" data-tab="workshop" type="button">Workshop</button>
        ${inbox}
      </nav>
    </header>
    ${renderBanner(brief, now, settings)}
    <main id="panel-brief" class="panel">${body}</main>
    <main id="panel-workshop" class="panel" hidden></main>`;
}
