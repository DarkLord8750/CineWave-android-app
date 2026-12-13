export const VolumeManager = {
  getVolume: async () => ({volume: 1}),
  setVolume: async () => undefined,
  showNativeVolumeUI: async () => undefined,
  addVolumeListener: () => ({remove: () => undefined}),
};

export default {VolumeManager};
