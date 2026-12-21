// Güncelleme yapılandırmasını gerçek GitHub reposuna karşı dener (indirmez, kurmaz):
//   electron test/updater.js
// Sürüm bilerek 0.0.1 yapılır; repoda latest.yml olan bir release varsa "update-available" görülür.
const { app } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
process.chdir(path.join(__dirname, '..'));
const pkg = require('../package.json');

app.setVersion('0.0.1');
app.whenReady().then(async () => {
  const { autoUpdater } = require('electron-updater');
  const pub = pkg.build.publish[0];
  const yml = path.join(os.tmpdir(), 'nooxshot-dev-app-update.yml');
  fs.writeFileSync(yml, `provider: github\nowner: ${pub.owner}\nrepo: ${pub.repo}\nupdaterCacheDirName: nooxshot-updater\n`);
  autoUpdater.forceDevUpdateConfig = true;
  autoUpdater.updateConfigPath = yml;
  autoUpdater.autoDownload = false;
  autoUpdater.logger = { info: (m) => console.log('[up] info', m), warn: (m) => console.log('[up] warn', m), error: () => {}, debug: () => {} };
  autoUpdater.on('update-available', (i) => console.log('[up] update-available', i.version, (i.files || []).map((f) => f.url).join(', ')));
  autoUpdater.on('update-not-available', (i) => console.log('[up] update-not-available', i.version));
  autoUpdater.on('error', (e) => console.log('[up] error', String(e.message || e).split('\n')[0]));
  try { await autoUpdater.checkForUpdates(); } catch { /* error olayı yazdı */ }
  setTimeout(() => app.exit(0), 500);
});
