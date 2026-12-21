'use strict';
const { BrowserWindow } = require('electron');
const path = require('path');
const paths = require('./paths');
const system = require('./system');
const { t } = require('./i18n');

let win = null;

function open() {
  if (win && !win.isDestroyed()) {
    if (win.isMinimized()) win.restore();
    win.show();
    win.focus();
    return;
  }
  win = new BrowserWindow({
    width: 560,
    height: 800,
    minWidth: 480,
    minHeight: 560,
    title: t('settings.windowTitle'),
    backgroundColor: '#0e1016',
    icon: path.join(paths.assets, 'icon.png'),
    autoHideMenuBar: true,
    titleBarStyle: 'hidden',
    titleBarOverlay: { color: '#0e1016', symbolColor: '#cfd3e1', height: 44 },
    webPreferences: {
      preload: paths.preload('settings-preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });
  win.setMenu(null);
  win.loadFile(paths.renderer('settings', 'settings.html'));
  win.on('closed', () => {
    win = null;
    // Kısayol kaydı sırasında pencere kapanırsa kısayol tekrar devreye girsin
    system.setPaused(false);
    system.applyHotkey({ silent: true });
  });
}

const isOpen = () => !!(win && !win.isDestroyed());
const send = (channel, data) => { if (isOpen()) win.webContents.send(channel, data); };
const setTitle = () => { if (isOpen()) win.setTitle(t('settings.windowTitle')); };

module.exports = { open, isOpen, send, setTitle };
