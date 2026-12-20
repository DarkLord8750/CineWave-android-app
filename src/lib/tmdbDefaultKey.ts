import {getEmbeddedAppExtra} from './appBuildConfig';

/**
 * Fallback TMDB API v3 key used only when the user has not saved a custom key
 * and no build-time TMDB_API_KEY env override is embedded. Never expose this
 * value in UI inputs, placeholders, logs, or error messages.
 */
const BUNDLED_TMDB_API_KEY = '0f1cb38b78550708e679db5cdcf34454';

export function resolveDefaultTmdbApiKey(): string {
  const embedded = String(getEmbeddedAppExtra().tmdbApiKey || '').trim();
  return embedded || BUNDLED_TMDB_API_KEY;
}
