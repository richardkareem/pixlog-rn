const path = require('path');
const {getDefaultConfig, mergeConfig} = require('@react-native/metro-config');
const defaultConfig = getDefaultConfig(__dirname);
const config = {
    watchFolders: [
        path.resolve(__dirname, '../rnlibs/pixlogsdk'),
    ],
    resolver: {
        nodeModulesPaths: [
            path.resolve(__dirname, 'node_modules'),
        ],
    },
    /**
     * [PERF] inlineRequires: true
     * Metro auto-converts top-level require() to inline requires in ALL files.
     * Modules are only initialized when first accessed, not when file is loaded.
     * This defers initialization of unused code paths at startup.
     */
    transformer: {
        getTransformOptions: async () => ({
            transform: {
                experimentalImportSupport: false,
                inlineRequires: true,
            },
        }),
    },
}
module.exports = mergeConfig(defaultConfig, config);