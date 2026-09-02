const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");

const config = getDefaultConfig(__dirname);

// Works around a Metro/react-native-web resolution bug on SDK 51 where
// package "exports" makes RN internals (e.g. Utilities/Platform) unresolvable
// for the web platform.
config.resolver.unstable_enablePackageExports = false;

module.exports = withNativeWind(config, { input: "./global.css" });
