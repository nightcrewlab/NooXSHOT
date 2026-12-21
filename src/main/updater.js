'use strict';
// GitHub Releases üzerinden sessiz otomatik güncelleme (electron-updater).
// Yeni sürüm arka planda iner; uygulama boştayken (seçim ekranı ve ayarlar kapalıyken)
// kurulum ekranı göstermeden kurulur ve NooXSHOT kendiliğinden yeniden açılır.
const { app } = require('electron');
const settings = require('./settings');
const { log } = require('./log');

const FIRST_CHECK_MS = 45 * 1000;          // açılışı yavaşlatmasın
const CHECK_EVERY_MS = 4 * 60 * 60 * 1000; // 4 saatte bir
const IDLE_RETRY_MS = 60 * 1000;           // meşgulse bir dakika sonra tekrar dene

let au = null;
let timer = null;
let installTimer = null;
let isBusy = () => false;
const listeners = new Set();
let st = { status: app.isPackaged ? 'idle' : 'dev', version: null, percent: 0, error: null, checkedAt: 0 };

function set(patch) {
  st = { ...st, ...patch };
  for (const fn of listeners) { try { fn(st); } catch { /* yoksay */ } }
}

function onChange(fn) { listeners.add(fn); }
const state = () => ({ ...st, current: app.getVersion(), auto: settings.get().autoUpdate !== false });

function lib() {
  if (au) return au;
  try {
    au = require('electron-updater').autoUpdater;
  } catch (e) {
    log('electron-updater yüklenemedi:', e.message);
    return null;
  }
  au.autoDownload = true;
  au.autoInstallOnAppQuit = true; // kullanıcı çıkış yaparsa da kurulsun
  au.allowPrerelease = false;
  au.logger = {
    info: (m) => log('[güncelleme]', String(m)),
    warn: (m) => log('[güncelleme] uyarı', String(m)),
    error: (m) => log('[güncelleme] hata', String(m)),
    debug: () => {}
  };
  au.on('checking-for-update', () => set({ status: 'checking', error: null }));
  au.on('update-not-available', () => set({ status: 'latest', checkedAt: Date.now() }));
  au.on('update-available', (info) => set({ status: 'downloading', version: info.version, percent: 0, checkedAt: Date.now() }));
  au.on('download-progress', (p) => set({ status: 'downloading', percent: Math.round(p.percent || 0) }));
  au.on('update-downloaded', (info) => {
    set({ status: 'ready', version: info.version, percent: 100 });
    log('güncelleme indirildi', { surum: info.version });
    if (settings.get().autoUpdate !== false) installWhenIdle();
  });
  au.on('error', (e) => {
    const msg = String((e && e.message) || e).split('\n')[0].slice(0, 160);
    // İndirilmiş bir güncelleme varsa hata onu silmesin
    if (st.status !== 'ready') set({ status: 'error', error: msg, checkedAt: Date.now() });
    log('güncelleme hatası', msg);
  });
  return au;
}

async function check({ manual = false } = {}) {
  if (!app.isPackaged) { set({ status: 'dev' }); return state(); }
  if (st.status === 'checking' || st.status === 'downloading' || st.status === 'installing') return state();
  if (st.status === 'ready') { if (manual) installWhenIdle(); return state(); }
  const u = lib();
  if (!u) { set({ status: 'error', error: 'electron-updater' }); return state(); }
  try {
    await u.checkForUpdates();
  } catch (e) {
    // 'error' olayı durumu zaten günceller
    log('güncelleme denetlenemedi', String((e && e.message) || e).slice(0, 200));
  }
  return state();
}

// Kullanıcı bir şey yaparken (seçim ekranı, ayarlar) araya girmeden kur
function installWhenIdle() {
  clearTimeout(installTimer);
  if (st.status !== 'ready') return;
  if (isBusy()) { installTimer = setTimeout(installWhenIdle, IDLE_RETRY_MS); return; }
  install();
}

function install() {
  const u = lib();
  if (!u || st.status !== 'ready') return { ok: false };
  log('güncelleme sessizce kuruluyor', { surum: st.version });
  set({ status: 'installing' });
  settings.set({ justUpdated: true });
  // isSilent: kurulum penceresi yok (NSIS /S); isForceRunAfter: bitince uygulama yeniden açılır
  setImmediate(() => {
    try { u.quitAndInstall(true, true); } catch (e) {
      settings.set({ justUpdated: false });
      set({ status: 'error', error: String(e.message || e) });
    }
  });
  return { ok: true };
}

// Ayarlar/tepsiden "Şimdi kur": beklemeden kurar
function installNow() {
  if (st.status !== 'ready') return { ok: false };
  return install();
}

// Periyodik denetim. Otomatik güncelleme kapalıysa yalnızca elle denetlenir.
function schedule() {
  clearTimeout(timer);
  if (!app.isPackaged || settings.get().autoUpdate === false) return;
  const run = () => {
    check().finally(() => { timer = setTimeout(run, CHECK_EVERY_MS); });
  };
  timer = setTimeout(run, st.checkedAt ? CHECK_EVERY_MS : FIRST_CHECK_MS);
}

function init({ isBusy: busy, onChange: fn } = {}) {
  if (busy) isBusy = busy;
  if (fn) onChange(fn);
  schedule();
}

module.exports = { init, check, installNow, schedule, state, onChange };
