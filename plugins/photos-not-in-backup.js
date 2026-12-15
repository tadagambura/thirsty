// Growth photos stay out of Android's cloud backup. It holds 25 MB per app and stops altogether above
// that, so photos would cost people the backup of their garden. Phone-to-phone transfer still has them.
const { withAndroidManifest, withDangerousMod } = require('expo/config-plugins');
const fs = require('fs');
const path = require('path');

// `growth/` is the folder in src/components/photos.ts.
const EXCLUDE = '<exclude domain="file" path="growth/" />';
const FILES = {
  // Android 11 and older
  kc_backup_rules: `<full-backup-content>\n  ${EXCLUDE}\n</full-backup-content>\n`,
  // Android 12 and newer
  kc_data_extraction_rules: `<data-extraction-rules>\n  <cloud-backup>\n    ${EXCLUDE}\n  </cloud-backup>\n</data-extraction-rules>\n`,
};

module.exports = (config) => {
  config = withDangerousMod(config, ['android', (c) => {
    const dir = path.join(c.modRequest.platformProjectRoot, 'app/src/main/res/xml');
    fs.mkdirSync(dir, { recursive: true });
    for (const [name, xml] of Object.entries(FILES)) fs.writeFileSync(path.join(dir, `${name}.xml`), `<?xml version="1.0" encoding="utf-8"?>\n${xml}`);
    return c;
  }]);
  return withAndroidManifest(config, (c) => {
    const app = c.modResults.manifest.application[0].$;
    app['android:fullBackupContent'] = '@xml/kc_backup_rules';
    app['android:dataExtractionRules'] = '@xml/kc_data_extraction_rules';
    return c;
  });
};
