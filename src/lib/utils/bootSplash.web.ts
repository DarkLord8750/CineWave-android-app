// Hard safety cap: 1100 ms vector draw animation + 1100 ms buffer.
export const SPLASH_FALLBACK_HIDE_MS = 2200;

export async function hideBootSplash(_options?: {fade?: boolean}): Promise<void> {
  return Promise.resolve();
}
