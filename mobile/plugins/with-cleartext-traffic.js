const { withAndroidManifest } = require('expo/config-plugins');

/**
 * Enables cleartext HTTP traffic on Android so the preview APK can connect
 * to a local HTTP backend (e.g. http://192.168.x.x:5000).
 * Remove this plugin once deployed behind HTTPS.
 */
module.exports = function withCleartextTraffic(config) {
  return withAndroidManifest(config, (modConfig) => {
    const application = modConfig.modResults.manifest.application?.[0];
    if (application) {
      application.$['android:usesCleartextTraffic'] = 'true';
    }
    return modConfig;
  });
};
