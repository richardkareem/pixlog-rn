import { AppRegistry } from 'react-native';
import App from './App';
import { HomeScreen } from './app';
import { SettingScreen } from './app';

AppRegistry.registerComponent('Pixlog', () => App);
AppRegistry.registerComponent('HomeScreen', () => HomeScreen);
AppRegistry.registerComponent('SettingScreen', () => SettingScreen);