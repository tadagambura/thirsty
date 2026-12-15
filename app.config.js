// Adds KC Ads on top of app.json: AdMob app ids from the build env, consent, iOS attribution
// and cross-promotion settings. See src/kit/ads/plugin.js and app-portfolio kit/ADS.md.
const withKcAds = require('./src/kit/ads/plugin');

const withPhotosNotInBackup = require('./plugins/photos-not-in-backup');
const { withAndroidManifest } = require('expo/config-plugins');

// Photos are optional, so phones and tablets without a camera can still install Thirsty.
const withOptionalCamera = (config) =>
  withAndroidManifest(config, (c) => {
    const { manifest } = c.modResults;
    const name = 'android.hardware.camera';
    manifest['uses-feature'] = [...(manifest['uses-feature'] || []).filter((f) => f.$['android:name'] !== name), { $: { 'android:name': name, 'android:required': 'false' } }];
    return c;
  });

// Taking a photo on Android 9 or older needs the storage permission the other apps drop.
module.exports = ({ config }) => withPhotosNotInBackup(withOptionalCamera(withKcAds(config, { tracking: true, keep: ['android.permission.WRITE_EXTERNAL_STORAGE'] })));
