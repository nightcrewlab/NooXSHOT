'use strict';
const { Tray, Menu, nativeImage, app, shell } = require('electron');
const path = require('path');
const paths = require('./paths');
const settings = require('./settings');
const system = require('./system');
const capture = require('./capture');
const settingsWindow = require('./settingsWindow');
const logger = require('./log');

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
      { label: 'Ekran görüntüsü al', click: () => capture.start({ delay: 200 }) },
      { label: 'Ayarlar', click: () => settingsWindow.open() },
      {
        label: s.runAsAdmin ? 'Açılışta yönetici olarak başlıyor (Ayarlar\'dan değiştirin)' : 'Bilgisayar açıldığında başlat',
        type: 'checkbox',
        enabled: !s.runAsAdmin,
        checked: !!s.autoStart,
        click: (item) => {
          settings.set({ autoStart: item.checked });
          system.applyAutoStart();
        }
      },
      { label: 'Günlük dosyasını göster', click: () => shell.showItemInFolder(logger.file()) },
      { type: 'separator' },
      { label: 'Çıkış', click: () => app.quit() }
    ])
  );
}

function create() {
  const icon = nativeImage.createFromPath(path.join(paths.assets, 'tray.png'));
  tray = new Tray(icon);
  tray.on('click', () => capture.start({ delay: 120 }));
  refresh();
}

module.exports = { create, refresh };
