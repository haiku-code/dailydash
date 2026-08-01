/** A source feed, as configured in config/sources.json. */
export interface SourceConfig {
  id: string;
  name: string;
  feedUrl: string;
  /** Filename under fixtures/, used when running offline. */
  fixture: string;
}

/** One entry as it comes out of the RSS parser, before we clean it up. */
export interface RawItem {
  title?: string;
  link?: string;
  description?: string;
  pubDate?: string;
  guid?: string;
  /**
   * Whatever the feed offered as subject labels, verbatim. WordPress sends one
   * <category> per subject; Ynet sends a single <tags> holding a comma-joined
   * list. Both land here untouched and normalize sorts them out.
   */
  category?: string | string[];
}

/** A cleaned-up article. Everything downstream works with this shape. */
export interface Article {
  /** Stable id derived from the canonical url. */
  id: string;
  title: string;
  /** Canonical url: absolute, tracking params removed. */
  url: string;
  /** Source id, e.g. "geektime". */
  source: string;
  /**
   * Source display name, e.g. "Geektime". What the card is labelled with.
   * The id is a slug and reads like one; the browser cannot open config to
   * look the name up, so it travels with the article.
   */
  sourceName: string;
  /** ISO 8601, UTC. */
  publishedAt: string;
  /** Plain text, no markup, no entities. */
  excerpt: string;
  tags: string[];
  /** Filled in by a Summarizer. */
  summary?: string;
}

/**
 * How one source fared during an ingest run.
 *
 * A feed that is down and a feed that had a quiet day both contribute no
 * articles. Recording the difference is the only way the page can tell you
 * which of the two happened.
 */
export interface SourceStatus {
  id: string;
  name: string;
  ok: boolean;
  /** Articles normalized out of this feed, before dedupe, window and ranking. */
  count: number;
  /** Why it failed. Absent when ok. */
  error?: string;
}

/** What one ingest run produces, and what the dashboard renders. */
export interface Brief {
  /** ISO 8601, UTC - when this brief was built. */
  fetchedAt: string;
  /** One entry per configured source, in config order. */
  sources: SourceStatus[];
  articles: Article[];
}

export interface AppSettings {
  interests: string[];
  windowHours: number;
  freshnessThresholdHours: number;
  maxArticles: number;
  /** Optional link to your mail client, shown in the header. */
  inboxUrl: string;
}

/**
 * Turns articles into articles-with-summaries.
 *
 * Two implementations ship with the app: an offline extractive one (default)
 * and one that shells out to the Claude Code CLI. Everything upstream of this
 * point is deterministic; everything about this step is not. That is why it
 * sits behind an interface.
 */
export interface Summarizer {
  readonly name: string;
  summarize(articles: Article[]): Promise<Article[]>;
}
