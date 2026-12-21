'use strict';
const { app, ipcMain, nativeImage, dialog, shell } = require('electron');
const fs = require('fs');
const path = require('path');
const settings = require('./settings');
const capture = require('./capture');
const ocr = require('./ocr');
const upload = require('./upload');
const system = require('./system');
const tray = require('./tray');
const clip = require('./clip');
const logger = require('./log');
const admin = require('./admin');
const { notify, notifyImportant } = require('./notify');
const settingsWindow = require('./settingsWindow');
const updater = require('./updater');
const i18n = require('./i18n');
const { t } = i18n;

const toBuf = (x) => (Buffer.isBuffer(x) ? x : Buffer.from(x));
const pad = (n) => String(n).padStart(2, '0');

function stamp() {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}_${pad(d.getHours())}-${pad(d.getMinutes())}-${pad(d.getSeconds())}`;
}

const EDITABLE = ['language', 'autoUpdate', 'allMonitors', 'lowLevelHook', 'openAfterUpload', 'notifications', 'translateLang', 'color', 'strokeSize', 'fontSize', 'ocrLang', 'mergeLines', 'uploadService'];

function register() {
  // ---- Seçim ekranı ----
  ipcMain.on('overlay:ready', () => capture.show());
  ipcMain.on('log:write', (_e, msg) => logger.log('[seçim ekranı]', String(msg).slice(0, 600)));
  ipcMain.on('overlay:close', () => capture.close());

  ipcMain.handle('image:copy', async (_e, data) => {
    await clip.writeImagePng(toBuf(data));
    notify('NooXSHOT', t('notify.copied'));
    return { ok: true };
  });

  ipcMain.handle('text:copy', async (_e, text) => {
    await clip.writeText(String(text || ''));
    return { ok: true };
  });

  ipcMain.handle('image:save', async (_e, data) => {
    const win = capture.getOverlay();
    const s = settings.get();
    const dir = s.saveDir && fs.existsSync(s.saveDir) ? s.saveDir : app.getPath('pictures');
    const options = {
      title: t('save.title'),
      defaultPath: path.join(dir, `NooXSHOT_${stamp()}.png`),
      buttonLabel: t('save.button'),
      filters: [
        { name: t('save.png'), extensions: ['png'] },
        { name: t('save.jpg'), extensions: ['jpg', 'jpeg'] }
      ]
    };
    // Seçim ekranı üstte kalır: ona bağlı diyalog da böylece oyun gibi üstte duran pencerelerin önünde açılır
    const r = win ? await dialog.showSaveDialog(win, options) : await dialog.showSaveDialog(options);
    if (win && !win.isDestroyed()) win.focus();
    if (r.canceled || !r.filePath) return { canceled: true };

    let file = r.filePath;
    let buf = toBuf(data);
    const ext = path.extname(file).toLowerCase();
    if (ext === '.jpg' || ext === '.jpeg') buf = nativeImage.createFromBuffer(buf).toJPEG(95);
    else if (ext !== '.png') file += '.png';

    await fs.promises.writeFile(file, buf);
    settings.set({ saveDir: path.dirname(file) });
    notify('NooXSHOT', t('notify.saved', { file: path.basename(file) }), () => shell.showItemInFolder(file));
    return { ok: true, path: file };
  });

  ipcMain.handle('image:upload', async (_e, data) => {
    try {
      const url = await upload.uploadImage(toBuf(data), settings.get().uploadService);
      await clip.writeText(url);
      const opened = settings.get().openAfterUpload !== false;
      if (opened) shell.openExternal(url).catch(() => {});
      notify('NooXSHOT', t(opened ? 'notify.uploadedOpened' : 'notify.uploaded', { url }), () => shell.openExternal(url));
      return { ok: true, url };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });

  ipcMain.handle('image:google', async (_e, data) => {
    const buf = toBuf(data);
    try {
      const url = await upload.uploadTemporary(buf);
      await shell.openExternal('https://lens.google.com/uploadbyurl?url=' + encodeURIComponent(url));
      return { ok: true };
    } catch {
      // Yükleme olmazsa: görsel panoya, Lens sayfası açılır, kullanıcı Ctrl+V yapar
      await clip.writeImagePng(buf);
      await shell.openExternal('https://lens.google.com/');
      notifyImportant('NooXSHOT', t('notify.lensFallback'));
      return { ok: true, fallback: true };
    }
  });

  ipcMain.handle('text:translate', async (_e, text) => {
    const body = String(text || '').trim();
    if (!body) return { ok: false };
    const tl = settings.get().translateLang || 'tr';
    const enc = encodeURIComponent(body);
    if (enc.length <= 1800) {
      await shell.openExternal(`https://translate.google.com/?sl=auto&tl=${encodeURIComponent(tl)}&text=${enc}&op=translate`);
      return { ok: true };
    }
    // Çok uzun metin bağlantıya sığmaz: panoya kopyala, boş çeviri sayfasını aç
    await clip.writeText(body);
    await shell.openExternal(`https://translate.google.com/?sl=auto&tl=${encodeURIComponent(tl)}&op=translate`);
    notifyImportant('NooXSHOT', t('notify.translateLong'));
    return { ok: true, clipboard: true };
  });

  ipcMain.handle('ocr:run', async (_e, data) => {
    try {
      return { ok: true, ...(await ocr.recognize(toBuf(data))) };
    } catch (e) {
      const msg = String((e && e.message) || e);
      const net = /fetch|network|ENOTFOUND|EAI_AGAIN|getaddrinfo|ECONN|timeout/i.test(msg);
      return {
        ok: false,
        error: net
          ? t('ocr.errNet')
          : t('ocr.errRun', { msg: msg.slice(0, 120) })
      };
    }
  });

  // ---- Ayarlar ----
  ipcMain.handle('settings:get-all', () => ({
    ...settings.get(),
    hotkeyLabel: system.hotkeyLabel(settings.get().hotkey),
    version: app.getVersion(),
    packaged: app.isPackaged,
    lang: i18n.lang(),
    update: updater.state()
  }));

  ipcMain.handle('settings:set', (_e, patch) => {
    const clean = {};
    for (const k of EDITABLE) if (patch && k in patch) clean[k] = patch[k];
    settings.set(clean);
    if ('lowLevelHook' in clean) system.applyHotkey({ silent: true });
    if ('language' in clean) {
      tray.refresh();
      settingsWindow.setTitle();
    }
    if ('autoUpdate' in clean) updater.schedule();
    return { ok: true, lang: i18n.lang() };
  });

  ipcMain.handle('settings:set-hotkey', (_e, accel) => {
    const r = system.setHotkey(accel);
    tray.refresh();
    return r;
  });

  ipcMain.handle('settings:reset-hotkey', () => {
    const r = system.resetHotkey();
    tray.refresh();
    return r;
  });

  // Kısayol kaydedilirken tuşu uygulamanın kendisi yakalamasın diye geçici olarak bırakılır
  ipcMain.handle('settings:hotkey-recording', (_e, on) => {
    system.setPaused(!!on);
    if (on) require('electron').globalShortcut.unregisterAll();
    else system.applyHotkey({ silent: true });
    return { ok: true };
  });

  ipcMain.handle('log:reveal', () => {
    shell.showItemInFolder(logger.file());
    return { ok: true };
  });

  ipcMain.handle('settings:set-autostart', (_e, on) => {
    settings.set({ autoStart: !!on });
    system.applyAutoStart();
    tray.refresh();
    return { ok: true };
  });

  ipcMain.handle('admin:status', () => ({ ...admin.status(), enabled: !!settings.get().runAsAdmin }));

  ipcMain.handle('admin:set', async (_e, on) => {
    const r = on ? await admin.enable() : await admin.disable();
    system.applyAutoStart();
    tray.refresh();
    return { ...r, status: { ...admin.status(), enabled: !!settings.get().runAsAdmin } };
  });

  ipcMain.handle('admin:restart', () => admin.restartElevated());

  // ---- Güncelleme ----
  ipcMain.handle('update:state', () => updater.state());
  ipcMain.handle('update:check', () => updater.check({ manual: true }));
  ipcMain.handle('update:install', () => updater.installNow());
  updater.onChange((st) => settingsWindow.send('update:state', st));

  ipcMain.handle('capture:start', () => {
    capture.start({ delay: 250 });
    return { ok: true };
  });
}

module.exports = { register };
