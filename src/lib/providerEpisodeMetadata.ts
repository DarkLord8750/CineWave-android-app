import type {EpisodeLink} from './providers/types';
import type {ProviderMetadata} from './zustand/metadataOverrideStore';
import {parseEpisodeName} from './localContent/model';

export type EpisodeMetadataCandidate = {
  season?: number;
  episode?: number;
  number?: number;
  thumbnail?: string;
  overview?: string;
};

function findMatchingEpisodeVideo<
  T extends EpisodeMetadataCandidate,
>(
  episodeTitle: string,
  seasonTitle: string,
  videos?: ReadonlyArray<T>,
): {season: number; number: number; matched: T} | undefined {
  if (!videos?.length) return undefined;
  const seasonMatch =
    seasonTitle.match(/(?:^|[^a-z0-9])(?:season[ ._-]*|s)(\d{1,3})(?!\d)/i) ||
    seasonTitle.match(/^\s*(\d{1,3})\s*$/);
  const dropdownSeason = seasonMatch ? Number(seasonMatch[1]) : undefined;
  const parsed = parseEpisodeName(episodeTitle, seasonTitle);
  const season = parsed.season ?? dropdownSeason;
  const bareNumber = episodeTitle.match(/^\s*(\d{1,4})(?:\s*$|[ .:_-](?!\d))/);
  const number =
    parsed.episode ?? (bareNumber ? Number(bareNumber[1]) : undefined);
  if (
    season === undefined ||
    number === undefined ||
    (dropdownSeason !== undefined && dropdownSeason !== season)
  ) {
    return undefined;
  }
  // Fractional/split episodes must not be silently matched to an integer episode.
  if (/(?:e|episode\s*|ep\s*|^\s*)\d+\.\d{1,2}(?!\d)(?:\D|$)/i.test(episodeTitle)) {
    return undefined;
  }
  const matched = videos.find(
    video =>
      video.season === season &&
      (video.episode ?? video.number) === number,
  );
  return matched ? {season, number, matched} : undefined;
}

export function applyProviderEpisodeMetadata<T extends EpisodeLink>(
  episode: T,
  seasonTitle: string,
  metadata?: ProviderMetadata,
): T {
  if (!metadata?.useEpisodeMetadata || metadata.type !== 'series')
    return episode;
  const match = findMatchingEpisodeVideo(
    episode.title,
    seasonTitle,
    metadata.videos,
  );
  if (!match) return episode;
  const {season, number, matched} = match;
  return {
    ...episode,
    title: matched.title?.trim()
      ? `S${season} E${number} · ${matched.title}`
      : episode.title,
    description: matched.overview?.trim() || episode.description,
    image: matched.thumbnail?.trim() || episode.image,
  };
}

/**
 * Automatically fills missing episode stills (and missing descriptions) from
 * already-loaded show metadata (e.g. Cinemeta `meta.videos`) without altering
 * provider episode titles or overriding explicit metadata.
 */
export function applyFallbackEpisodeStills<T extends EpisodeLink>(
  episode: T,
  seasonTitle: string,
  videos?: ReadonlyArray<EpisodeMetadataCandidate>,
): T {
  if (episode.image?.trim() && episode.description?.trim()) return episode;
  const match = findMatchingEpisodeVideo(episode.title, seasonTitle, videos);
  if (!match) return episode;
  const image = episode.image?.trim() || match.matched.thumbnail?.trim();
  const description =
    episode.description?.trim() || match.matched.overview?.trim();
  if (image === episode.image && description === episode.description) {
    return episode;
  }
  return {
    ...episode,
    ...(image ? {image} : {}),
    ...(description ? {description} : {}),
  };
}
