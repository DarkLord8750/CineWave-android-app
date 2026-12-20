import {computeResumeTarget} from '../src/lib/seasonResume';

const ep = (title: string, link: string) => ({title, link});

describe('computeResumeTarget', () => {
  it('returns an instant start CTA for a single-link movie with no history', () => {
    expect(
      computeResumeTarget({
        chronologicalItems: [ep('', 'https://stream.example/movie')],
        readProgress: () => ({}),
        fallbackTitle: 'Street Fighter',
      }),
    ).toEqual({
      mode: 'start',
      title: 'Street Fighter',
      link: 'https://stream.example/movie',
    });
  });

  it('prefers explicit item title for fresh multi-episode series', () => {
    expect(
      computeResumeTarget({
        chronologicalItems: [
          ep('Episode 1', 'https://stream.example/e1'),
          ep('Episode 2', 'https://stream.example/e2'),
        ],
        readProgress: () => ({}),
        fallbackTitle: 'Andor',
      }),
    ).toEqual({
      mode: 'start',
      title: 'Episode 1',
      link: 'https://stream.example/e1',
    });
  });

  it('resumes an in-progress item with progress fraction and remaining time', () => {
    expect(
      computeResumeTarget({
        chronologicalItems: [ep('1080p Stream', 'https://stream.example/m1')],
        lastPlayed: {link: 'https://stream.example/m1', title: '1080p Stream'},
        readProgress: () => ({position: 600, duration: 2400}),
      }),
    ).toEqual({
      mode: 'resume',
      title: '1080p Stream',
      link: 'https://stream.example/m1',
      progress: 0.25,
      remainingSeconds: 1800,
    });
  });

  it('advances to next unwatched episode when current is over 85% complete', () => {
    expect(
      computeResumeTarget({
        chronologicalItems: [
          ep('Episode 1', 'e1'),
          ep('Episode 2', 'e2'),
        ],
        lastPlayed: {link: 'e1', title: 'Episode 1'},
        readProgress: link => (link === 'e1' ? {position: 90, duration: 100} : {}),
      }),
    ).toEqual({
      mode: 'next',
      title: 'Episode 2',
      link: 'e2',
    });
  });

  it('returns null when there are no playable items', () => {
    expect(
      computeResumeTarget({
        chronologicalItems: [],
        readProgress: () => ({}),
      }),
    ).toBeNull();
  });
});
