const { getDefaultConfig } = require("expo/metro-config");
const { withUniwindConfig } = require("uniwind/metro");

const config = getDefaultConfig(__dirname);

// Libraries bring these and the app never uses them: RevenueCat and Better Auth for the browser, and
// zod's own messages in every language.
const UNUSED = [
	"@revenuecat/purchases-js-hybrid-mappings",
	"../../plugins/cross-domain/client.js",
	"../locales/index.cjs",
];
config.resolver.resolveRequest = (context, name, platform) =>
	UNUSED.includes(name) ? { type: "empty" } : context.resolveRequest(context, name, platform);

module.exports = withUniwindConfig(config, {
	cssEntryFile: "./src/global.css",
	dtsFile: "./src/uniwind-types.d.ts",
});
