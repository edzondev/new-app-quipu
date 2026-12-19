// RevenueCat asks for singleTop: with Expo's singleTask, Android cancels a Google Play purchase when
// the person leaves the app to approve it in their bank's app.
const { AndroidConfig, withAndroidManifest } = require("expo/config-plugins");

module.exports = (config) =>
	withAndroidManifest(config, (next) => {
		const activity = AndroidConfig.Manifest.getMainActivityOrThrow(next.modResults);
		activity.$["android:launchMode"] = "singleTop";
		return next;
	});
