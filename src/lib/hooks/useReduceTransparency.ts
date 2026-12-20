import {useEffect, useState} from 'react';
import {AccessibilityInfo} from 'react-native';

/**
 * Tracks the OS "Reduce Transparency" accessibility preference so frosted/glass
 * surfaces fall back to solid, high-contrast fills when enabled.
 */
export function useReduceTransparency(): boolean {
  const [reduceTransparency, setReduceTransparency] = useState(false);

  useEffect(() => {
    let active = true;
    AccessibilityInfo?.isReduceTransparencyEnabled?.()
      .then(enabled => {
        if (active) setReduceTransparency(Boolean(enabled));
      })
      .catch(() => {});
    const sub = AccessibilityInfo?.addEventListener?.(
      'reduceTransparencyChanged',
      enabled => setReduceTransparency(Boolean(enabled)),
    );
    return () => {
      active = false;
      sub?.remove?.();
    };
  }, []);

  return reduceTransparency;
}
