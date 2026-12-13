import type {ViewProps} from 'react-native';
import type {AmbientBars, AmbientColors} from '../../../lib/player/ambient';

export default function NativeAmbientGlow(
  _props: ViewProps & {
    palette: AmbientColors;
    bars: AmbientBars;
    intensity: number;
    spread: number;
    responseMs: number;
  },
) {
  return null;
}
