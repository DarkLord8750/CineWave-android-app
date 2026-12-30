import {
  classifyMatchScore,
  rankSearchGroups,
  scoreSearchMatch,
  sortPostsByRelevance,
} from '../src/lib/search/searchRanking';

describe('searchRanking', () => {
  it('ranks exact matches above starts-with, phrase, and similar titles', () => {
    const exact = scoreSearchMatch('Inception', 'Inception');
    const exactWithTags = scoreSearchMatch(
      'Inception',
      'Inception (2010) 1080p BluRay Dual Audio Hindi',
    );
    const startsWith = scoreSearchMatch('Inception', 'Inception: The Cobol Job');
    const contains = scoreSearchMatch('Inception', 'Making of Inception');
    const partial = scoreSearchMatch('Harry Potter', 'Harry and the Hendersons');
    const none = scoreSearchMatch('Inception', 'Avengers Endgame');

    expect(exact).toBe(100);
    expect(exactWithTags).toBe(100);
    expect(startsWith).toBeGreaterThan(contains);
    expect(contains).toBeGreaterThan(partial);
    expect(partial).toBeGreaterThan(none);
    expect(none).toBe(0);
    expect(classifyMatchScore(exact)).toBe('exact');
    expect(classifyMatchScore(partial)).toBe('similar');
    expect(classifyMatchScore(none)).toBe('none');
  });

  it('sorts posts within a provider by relevance descending', () => {
    const {sorted, exactCount, topScore} = sortPostsByRelevance('Money Heist', [
      {title: 'Money Heist Korea'},
      {title: 'Money Ball'},
      {title: 'Money Heist (2017) 1080p Hindi'},
    ]);

    expect(sorted.map(p => p.title)).toEqual([
      'Money Heist (2017) 1080p Hindi',
      'Money Heist Korea',
      'Money Ball',
    ]);
    expect(exactCount).toBe(1);
    expect(topScore).toBe(100);
  });

  it('surfaces providers with exact matches at the top even if they settled last', () => {
    const ranked = rankSearchGroups('King', [
      {
        providerValue: 'fastSimilar',
        Posts: [{title: 'Kingdom of Heaven'}, {title: 'The King Maker'}],
      },
      {
        providerValue: 'slowExact',
        Posts: [{title: 'King (2026) 720p WEB-DL'}],
      },
    ]);

    expect(ranked[0].providerValue).toBe('slowExact');
    expect(ranked[0].tier).toBe('exact');
    expect(ranked[1].providerValue).toBe('fastSimilar');
  });
});
