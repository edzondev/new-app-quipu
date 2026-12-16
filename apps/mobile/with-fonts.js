// Expo includes expo-font. Resolve its config plugin from Expo under pnpm.
const withFonts = require(
	require.resolve("expo-font/app.plugin.js", { paths: [require.resolve("expo")] }),
).default;
module.exports = (config) => withFonts(config, { android: { fonts: ["./assets/fonts"] } });
