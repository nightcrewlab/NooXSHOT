'use strict';
const { Notification, nativeImage } = require('electron');
const path = require('path');
const paths = require('./paths');
const settings = require('./settings');

const live = new Set();
let icon = null;

// Bilgi amaçlı bildirim: ayarlardan kapatılabilir
function notify(title, body, onClick) {
  if (settings.get().notifications === false) return;
  notifyImportant(title, body, onClick);
}

// Hata ya da kullanıcının yapması gereken bir adım: ayardan bağımsız her zaman gösterilir
function notifyImportant(title, body, onClick) {
  if (!Notification.isSupported()) return;
  icon = icon || nativeImage.createFromPath(path.join(paths.assets, 'icon.png'));
  const n = new Notification({ title, body, icon, silent: true });
  live.add(n);
  n.on('click', () => { if (onClick) onClick(); });
  n.on('close', () => live.delete(n));
  n.show();
}

module.exports = { notify, notifyImportant };
