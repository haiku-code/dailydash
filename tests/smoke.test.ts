import { describe, expect, it } from 'vitest';
import sources from '../config/sources.json';
import settings from '../config/settings.json';

describe('configuration', () => {
  it('defines at least one source with a feed url and a fixture', () => {
    expect(sources.length).toBeGreaterThan(0);
    for (const source of sources) {
      expect(source.id).toBeTruthy();
      expect(source.feedUrl).toMatch(/^https?:\/\//);
      expect(source.fixture).toMatch(/\.xml$/);
    }
  });

  it('has a sane window and article cap', () => {
    expect(settings.windowHours).toBeGreaterThan(0);
    expect(settings.maxArticles).toBeGreaterThan(0);
  });
});
