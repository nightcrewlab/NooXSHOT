'use strict';
const { app, Menu, globalShortcut } = require('electron');
const settings = require('./settings');
const system = require('./system');
const settingsWindow = require('./settingsWindow');
const tray = require('./tray');
const ipc = require('./ipc');
const ocr = require('./ocr');
const { notify } = require('./notify');
const { log } = require('./log');
const capture = require('./capture');
const { boost } = require('./priority');
const updater = require('./updater');
const { t } = require('./i18n');

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.setAppUserModelId('com.noox.shot');
  Menu.setApplicationMenu(null);
  if (app.dock) app.dock.hide();

  // Uygulama bir tepsi uygulaması: pencereler kapanınca çıkmaz.
  app.on('window-all-closed', () => {});
  // Açılış görevi --hidden ile başlar; zaten çalışıyorsa ayarlar penceresi fırlamasın
  app.on('second-instance', (_e, argv) => { if (!argv.includes('--hidden')) settingsWindow.open(); });
  // Pencerelere dosya sürüklenince sayfa değişmesin; yeni pencere de açılmasın
  app.on('web-contents-created', (_e, wc) => {
    wc.on('will-navigate', (e) => e.preventDefault());
    wc.setWindowOpenHandler(() => ({ action: 'deny' }));
  });

  app.whenReady().then(() => {
    settings.load();
    ipc.register();
    tray.create();

    log('NooXSHOT başladı', { version: app.getVersion(), packaged: app.isPackaged, platform: process.platform, argv: process.argv.slice(1) });
    const ok = system.applyHotkey();
    system.applyAutoStart();

    // Basış anındaki gecikmeyi azaltmak için önceden ısınma: yedek seçim penceresi + ekran yakalayıcı
    boost();
    capture.prewarm();
    capture.warmup();

    // Sessiz güncellemeden sonra yeniden açılınca karşılama bildirimi çıkmasın
    const afterUpdate = !!settings.get().justUpdated || process.argv.includes('--updated');
    if (settings.get().justUpdated) settings.set({ justUpdated: false });
    if (afterUpdate) log('güncelleme sonrası açılış', { version: app.getVersion() });

    if (ok && !process.argv.includes('--hidden') && !afterUpdate) {
      notify(t('app.running.title'), t('app.running.body', { key: system.hotkeyLabel(settings.get().hotkey) }));
    }

    let lastStatus = null; // indirme ilerlemesinde tepsi menüsü her seferinde yeniden kurulmasın
    updater.init({
      isBusy: () => capture.isBusy() || settingsWindow.isOpen(),
      onChange: (st) => { if (st.status !== lastStatus) { lastStatus = st.status; tray.refresh(); } }
    });
  });

  app.on('will-quit', () => {
    globalShortcut.unregisterAll();
    ocr.shutdown();
    system.shutdown();
  });
}
