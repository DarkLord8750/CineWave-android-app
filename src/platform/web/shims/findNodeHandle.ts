/**
 * Web/Desktop shim for react-native's findNodeHandle.
 * react-native-web throws unconditionally when findNodeHandle() is called,
 * which crashes screens that include Android TV nextFocus* helpers.
 * Returning null safely disables numeric TV node handles on web/desktop
 * without affecting Android, Android TV, or iOS builds.
 */
export default function findNodeHandle(_component: unknown): number | null {
  return null;
}
