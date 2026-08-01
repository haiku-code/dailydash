import type { Article, Summarizer } from '../types';
import { firstSentences, truncateWords } from '../core/text';

/**
 * The offline default: take the first couple of sentences of the excerpt.
 *
 * It is not clever and it is not meant to be. It is deterministic, it needs no
 * network and no credentials, and it gives every other part of the pipeline a
 * summary to work with. Swap in CliSummarizer when you want a real one.
 */
export class ExtractiveSummarizer implements Summarizer {
  readonly name = 'extractive';

  async summarize(articles: Article[]): Promise<Article[]> {
    return articles.map((article) => ({
      ...article,
      summary: truncateWords(firstSentences(article.excerpt, 2), 280) || article.title,
    }));
  }
}
