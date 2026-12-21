'use strict';
const { app } = require('electron');
const fs = require('fs');
const path = require('path');

const DEFAULTS = {
  hotkey: process.platform === 'darwin' ? 'Control+Shift+S' : 'PrintScreen',
  autoStart: true,
  allMonitors: true,
  ocrLang: 'tur+eng',
  mergeLines: false,
  uploadService: 'catbox',
  saveDir: '',
  color: '#ff3b5c',
  strokeSize: 4,
  fontSize: 22,
  lowLevelHook: true,
  openAfterUpload: true,
  notifications: true,
  translateLang: 'tr',
  runAsAdmin: false,
  language: 'auto',       // 'auto' | 'tr' | 'en'
  autoUpdate: true,       // GitHub'dan sessiz güncelleme
  justUpdated: false      // güncelleme sonrası ilk açılışta karşılama bildirimi gösterilmesin
};

let cache = null;
let file = null;

function load() {
  file = path.join(app.getPath('userData'), 'settings.json');
  try {
    cache = { ...DEFAULTS, ...JSON.parse(fs.readFileSync(file, 'utf8')) };
  } catch {
    cache = { ...DEFAULTS };
  }
  return cache;
}

function get() {
  return cache || load();
}

function set(patch) {
  cache = { ...get(), ...patch };
  try {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    // Yazarken kapanırsa ayarlar bozulup varsayılana dönmesin: önce geçici dosyaya yaz
    const tmp = file + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(cache, null, 2));
    fs.renameSync(tmp, file);
  } catch (e) {
    console.error('Ayarlar kaydedilemedi:', e);
  }
  return cache;
}

module.exports = { DEFAULTS, load, get, set };
