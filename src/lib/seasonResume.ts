import {ResumeTarget} from '../components/EpisodeResumeCard';
import {EpisodeLink, Link} from './providers/types';

export interface WatchProgressEntry {
  position?: number;
  duration?: number;
}

export interface LastPlayedEntry {
  link: string;
  title?: string;
  season?: string;
}

/**
 * Resolves the primary quick-play / resume card state for both multi-episode
 * series and single-link movies.
 */
export function computeResumeTarget({
  chronologicalItems,
  lastPlayed,
  lastSeason,
  readProgress,
  fallbackTitle,
  sameLink = (a, b) => a === b,
}: {
  chronologicalItems: EpisodeLink[];
  lastPlayed?: LastPlayedEntry | null;
  lastSeason?: Link;
  readProgress: (link: string) => WatchProgressEntry;
  fallbackTitle?: string;
  sameLink?: (a: string, b: string) => boolean;
}): (ResumeTarget & {link?: string}) | null {
  if (lastPlayed && lastSeason) {
    // Last episode is in another season: switch to it on press.
    return {
      mode: 'resume',
      seasonTitle: lastSeason.title,
      title: lastPlayed.title || 'Last episode',
    };
  }
  const index = lastPlayed
    ? chronologicalItems.findIndex(item => sameLink(item.link, lastPlayed.link))
    : -1;
  if (index >= 0) {
    const item = chronologicalItems[index];
    const {position = 0, duration = 0} = readProgress(item.link);
    const fraction = duration > 0 ? position / duration : 0;
    if (fraction > 0.85) {
      const next = chronologicalItems.slice(index + 1).find(candidate => {
        const progress = readProgress(candidate.link);
        return !(
          progress.duration &&
          progress.position !== undefined &&
          progress.position / progress.duration > 0.85
        );
      });
      return next ? {mode: 'next', title: next.title, link: next.link} : null;
    }
    return {
      mode: 'resume',
      title: item.title,
      link: item.link,
      progress: fraction || undefined,
      remainingSeconds:
        duration > 1 && position > 0 ? duration - position : undefined,
    };
  }
  if (chronologicalItems.length >= 1) {
    return {
      mode: 'start',
      title: chronologicalItems[0].title || fallbackTitle || 'Play now',
      link: chronologicalItems[0].link,
    };
  }
  return null;
}
