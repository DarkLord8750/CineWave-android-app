import '@expo/metro-runtime';
import {registerRootComponent} from 'expo';
import App from './src/App';
import {installVegaLog} from './src/lib/logging/vegaLog';

if (!__DEV__) {
  console.trace = () => {};
}
installVegaLog(__DEV__);

registerRootComponent(App);
