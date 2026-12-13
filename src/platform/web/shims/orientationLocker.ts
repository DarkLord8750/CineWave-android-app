export const PORTRAIT = 'PORTRAIT';
export const LANDSCAPE = 'LANDSCAPE';
export const LANDSCAPE_LEFT = 'LANDSCAPE-LEFT';
export const LANDSCAPE_RIGHT = 'LANDSCAPE-RIGHT';

export const OrientationLocker = () => null;

const Orientation = {
  lockToPortrait: () => undefined,
  lockToLandscape: () => undefined,
  lockToLandscapeLeft: () => undefined,
  lockToLandscapeRight: () => undefined,
  unlockAllOrientations: () => undefined,
  getOrientation: (cb?: (o: string) => void) => cb?.(LANDSCAPE),
  addOrientationListener: () => undefined,
  removeOrientationListener: () => undefined,
  addDeviceOrientationListener: () => undefined,
  removeDeviceOrientationListener: () => undefined,
};

export default Orientation;
