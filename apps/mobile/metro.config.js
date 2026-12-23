const { getSentryExpoConfig } = require("@sentry/react-native/metro");
const { withUniwindConfig } = require("uniwind/metro");

// biome-ignore lint/correctness/noGlobalDirnameFilename: Expo loads Metro configuration as CommonJS.
const config = withUniwindConfig(getSentryExpoConfig(__dirname), {
  cssEntryFile: "./global.css",
});

module.exports = config;
