export const cache = {
  clear: () => undefined,
  get: () => undefined,
  set: () => undefined,
};

export const getColors = async () => ({
  platform: 'web' as const,
  dominant: '#0A84FF',
  vibrant: '#0A84FF',
  darkVibrant: '#0B1730',
  lightVibrant: '#64B5FF',
  darkMuted: '#090E1B',
  lightMuted: '#94A3B8',
  muted: '#1E293B',
});

export default {cache, getColors};
