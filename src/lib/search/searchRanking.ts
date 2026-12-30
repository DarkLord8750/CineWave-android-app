/**
 * Relevance scoring and ranking for cross-provider search results.
 * Ensures exact title matches always surface at the top (both within each
 * provider row and across provider rows), even if the matching provider finishes last.
 */

export type SearchMatchTier = 'exact' | 'strong' | 'similar' | 'none';

const RELEASE_NOISE_RE =
  /\b(19|20)\d{2}\b|\b(480p|720p|1080p|2160p|4k|hdr|dv|web\s*dl|web\s*rip|hd\s*rip|blu\s*ray|brrip|hdtv|camrip|hdcam|dvdrip|x264|x265|hevc|avc|10bit|aac|dd\s*5\s*1|atmos|dual\s*audio|hindi|english|tamil|telugu|malayalam|bengali|subbed|dubbed|esub|hc|season\s*\d+|s\d{1,2})\b/gi;

const LEADING_ARTICLE_RE = /^(the|a|an)\s+/;

export function normalizeSearchText(value?: string | null): string {
  if (!value) {
    return '';
  }
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function stripReleaseNoise(normalizedTitle: string): string {
  return normalizedTitle
    .replace(RELEASE_NOISE_RE, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function scoreSearchMatch(query: string, title?: string | null): number {
  const normQuery = normalizeSearchText(query);
  if (!normQuery) {
    return 0;
  }
  const normTitle = normalizeSearchText(title);
  if (!normTitle) {
    return 0;
  }

  const cleanTitle = stripReleaseNoise(normTitle) || normTitle;
  const queryNoArticle = normQuery.replace(LEADING_ARTICLE_RE, '');
  const titleNoArticle = cleanTitle.replace(LEADING_ARTICLE_RE, '');

  // Exact matches (with or without release tags / leading articles).
  if (normTitle === normQuery || cleanTitle === normQuery) {
    return 100;
  }
  if (titleNoArticle === queryNoArticle && queryNoArticle.length > 0) {
    return 92;
  }

  // Starts with exact query phrase.
  if (cleanTitle.startsWith(`${normQuery} `) || normTitle.startsWith(`${normQuery} `)) {
    const lengthPenalty = Math.min(12, Math.floor((cleanTitle.length - normQuery.length) / 6));
    return 84 - lengthPenalty;
  }

  // Contains full query phrase.
  if (
    cleanTitle.includes(` ${normQuery} `) ||
    cleanTitle.endsWith(` ${normQuery}`) ||
    cleanTitle.includes(normQuery)
  ) {
    const lengthPenalty = Math.min(12, Math.floor((cleanTitle.length - normQuery.length) / 8));
    return 70 - lengthPenalty;
  }

  const queryTokens = Array.from(new Set(normQuery.split(' ').filter(Boolean)));
  const titleTokens = new Set(cleanTitle.split(' ').filter(Boolean));
  if (queryTokens.length === 0 || titleTokens.size === 0) {
    return 0;
  }

  let matchedCount = 0;
  let partialCount = 0;
  for (const token of queryTokens) {
    if (titleTokens.has(token)) {
      matchedCount += 1;
    } else if (
      token.length >= 3 &&
      cleanTitle.split(' ').some(word => word.startsWith(token) || word.includes(token))
    ) {
      partialCount += 1;
    }
  }

  if (matchedCount === queryTokens.length) {
    const ratio = queryTokens.length / Math.max(queryTokens.length, titleTokens.size);
    return Math.round(44 + ratio * 18); // 44..62
  }
  if (matchedCount > 0 || partialCount > 0) {
    const weighted = (matchedCount + partialCount * 0.5) / queryTokens.length;
    return Math.max(10, Math.round(weighted * 38)); // 10..38
  }
  return 0;
}

export function classifyMatchScore(score: number): SearchMatchTier {
  if (score >= 88) {
    return 'exact';
  }
  if (score >= 58) {
    return 'strong';
  }
  if (score > 0) {
    return 'similar';
  }
  return 'none';
}

export function sortPostsByRelevance<T extends {title?: string}>(
  query: string,
  posts: T[],
): {sorted: T[]; topScore: number; exactCount: number; strongCount: number} {
  if (!posts || posts.length === 0) {
    return {sorted: [], topScore: 0, exactCount: 0, strongCount: 0};
  }
  const scored = posts.map((post, index) => ({
    post,
    index,
    score: scoreSearchMatch(query, post?.title),
  }));
  scored.sort((a, b) => {
    if (b.score !== a.score) {
      return b.score - a.score;
    }
    return a.index - b.index;
  });

  let exactCount = 0;
  let strongCount = 0;
  for (const item of scored) {
    if (item.score >= 88) {
      exactCount += 1;
    }
    if (item.score >= 58) {
      strongCount += 1;
    }
  }
  return {
    sorted: scored.map(item => item.post),
    topScore: scored[0]?.score ?? 0,
    exactCount,
    strongCount,
  };
}

export function rankSearchGroups<
  T extends {Posts: Array<{title?: string}>; providerValue: string},
>(
  query: string,
  groups: T[],
): Array<T & {topScore: number; exactCount: number; strongCount: number; tier: SearchMatchTier}> {
  return groups
    .map(group => {
      const {sorted, topScore, exactCount, strongCount} = sortPostsByRelevance(
        query,
        group.Posts,
      );
      return {
        ...group,
        Posts: sorted,
        topScore,
        exactCount,
        strongCount,
        tier: classifyMatchScore(topScore),
      };
    })
    .sort((a, b) => {
      // Exact-match providers always come first.
      const aExact = a.exactCount > 0 ? 1 : 0;
      const bExact = b.exactCount > 0 ? 1 : 0;
      if (aExact !== bExact) {
        return bExact - aExact;
      }
      if (b.topScore !== a.topScore) {
        return b.topScore - a.topScore;
      }
      if (b.strongCount !== a.strongCount) {
        return b.strongCount - a.strongCount;
      }
      return b.Posts.length - a.Posts.length;
    });
}
