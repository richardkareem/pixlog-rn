/**
 * [PERF] Lazy Screen Registration
 * 
 * Only HomeScreen is eagerly imported (needed at startup).
 * All other screens use require() INSIDE the factory function so their
 * module trees (Redux, axios, etc.) are only parsed & executed when
 * the screen is actually rendered — not at bundle load time.
 * 
 * .default is needed because require() returns the full module object,
 * e.g. { default: Component }, unlike import which auto-resolves default export.
 * 
 * Before: 17 eager imports → ~3s startup
 * After:  1 eager import  → <1s startup
 */
import { AppRegistry } from 'react-native';
import { HomeScreen } from './app'; // eager — first screen at startup

AppRegistry.registerComponent('HomeScreen', () => HomeScreen);

// Everything below is lazily loaded on-demand (only when the screen is actually rendered)
AppRegistry.registerComponent('Pixlog', () => require('./App').default);
AppRegistry.registerComponent('SettingScreen', () => require('./app').SettingScreen);
AppRegistry.registerComponent('HighlightDetailScreen', () =>
  require('./app/modules/home/highlight-detail').default);
AppRegistry.registerComponent('HighlightListScreen', () =>
  require('./app/modules/home/highlight-list').default);

AppRegistry.registerComponent('PokemonScreen1', () =>
  require('./app/components/withReduxProvider').withReduxProvider(
    require('./app/modules/pokemon/PokemonScreen1').default
  ));
AppRegistry.registerComponent('PokemonScreen2', () =>
  require('./app/components/withReduxProvider').withReduxProvider(
    require('./app/modules/pokemon/PokemonScreen2').default
  ));
AppRegistry.registerComponent('PokemonScreen3', () =>
  require('./app/components/withReduxProvider').withReduxProvider(
    require('./app/modules/pokemon/PokemonScreen3').default
  ));
AppRegistry.registerComponent('PokemonScreen4', () =>
  require('./app/components/withReduxProvider').withReduxProvider(
    require('./app/modules/pokemon/PokemonScreen4').default
  ));
AppRegistry.registerComponent('PokemonScreen5', () =>
  require('./app/components/withReduxProvider').withReduxProvider(
    require('./app/modules/pokemon/PokemonScreen5').default
  ));
AppRegistry.registerComponent('PokemonScreen6', () =>
  require('./app/components/withReduxProvider').withReduxProvider(
    require('./app/modules/pokemon/PokemonScreen6').default
  ));
AppRegistry.registerComponent('PokemonScreen7', () =>
  require('./app/components/withReduxProvider').withReduxProvider(
    require('./app/modules/pokemon/PokemonScreen7').default
  ));
AppRegistry.registerComponent('PokemonScreen8', () =>
  require('./app/components/withReduxProvider').withReduxProvider(
    require('./app/modules/pokemon/PokemonScreen8').default
  ));
AppRegistry.registerComponent('PokemonScreen9', () =>
  require('./app/components/withReduxProvider').withReduxProvider(
    require('./app/modules/pokemon/PokemonScreen9').default
  ));
AppRegistry.registerComponent('PokemonScreen10', () =>
  require('./app/components/withReduxProvider').withReduxProvider(
    require('./app/modules/pokemon/PokemonScreen10').default
  ));