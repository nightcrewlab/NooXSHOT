'use strict';
const { Tray, Menu, nativeImage, app, shell } = require('electron');
const path = require('path');
const paths = require('./paths');
const settings = require('./settings');
const system = require('./system');
const capture = require('./capture');
const settingsWindow = require('./settingsWindow');
const logger = require('./log');
const updater = require('./updater');
const { t } = require('./i18n');

let tray = null;

function refresh() {
  if (!tray) return;
  const s = settings.get();
  const label = system.hotkeyLabel(s.hotkey);
  tray.setToolTip(`NooXSHOT — ${label}`);
  tray.setContextMenu(
    Menu.buildFromTemplate([
      { label: `NooXSHOT  (${label})`, enabled: false },
      { type: 'separator' },
      { label: t('tray.capture'), click: () => capture.start({ delay: 200 }) },
      { label: t('tray.settings'), click: () => settingsWindow.open() },
      {
        label: s.runAsAdmin ? t('tray.autostartAdmin') : t('tray.autostart'),
        type: 'checkbox',
        enabled: !s.runAsAdmin,
        checked: !!s.autoStart,
        click: (item) => {
          settings.set({ autoStart: item.checked });
          system.applyAutoStart();
        }
      },
      { label: t('tray.log'), click: () => shell.showItemInFolder(logger.file()) },
      updateItem(),
      { type: 'separator' },
      { label: t('tray.quit'), click: () => app.quit() }
    ])
  );
}

// Güncelleme indirildiyse menüde hemen kurma seçeneği, yoksa elle denetleme
function updateItem() {
  const st = updater.state();
  if (st.status === 'ready') return { label: t('tray.updateReady', { version: st.version }), click: () => updater.installNow() };
  return { label: t('tray.update'), enabled: app.isPackaged && st.status !== 'checking' && st.status !== 'downloading', click: () => updater.check({ manual: true }) };
}

function create() {
  const icon = nativeImage.createFromPath(path.join(paths.assets, 'tray.png'));
  tray = new Tray(icon);
  tray.on('click', () => capture.start({ delay: 120 }));
  refresh();
}

module.exports = { create, refresh };
