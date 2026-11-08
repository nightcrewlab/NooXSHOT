'use strict';
const { app, globalShortcut } = require('electron');
const settings = require('./settings');
const capture = require('./capture');
const { notifyImportant } = require('./notify');
const { log } = require('./log');

const BARE_OK = /^(F\d{1,2}|PrintScreen|Insert|Scrolllock)$/;

let paused = false;      // kısayol kaydedilirken tetiklenmesin
let lastEvent = 0;       // kısayoldan gelen son olay (yok sayılanlar dahil)
let released = true;     // tuş bırakıldı mı (yalnızca klavye kancası bilebilir)
let hook = null;         // { mod, handler, upHandler }
let hookStarted = false;

function hotkeyLabel(accel) {
  return String(accel || '')
    .replace('CommandOrControl', 'Ctrl')
    .replace('Control', 'Ctrl')
    .replace('Super', 'Win')
    .replace(/\+/g, ' + ');
}

// Tek başına harf/rakam gibi tuşlar tüm sistemde yazmayı bozar, bunlara izin verilmez.
function isValidAccel(accel) {
  if (typeof accel !== 'string' || !accel) return false;
  const parts = accel.split('+');
  const key = parts[parts.length - 1];
  if (!key) return false;
  return parts.length > 1 || BARE_OK.test(key);
}

// Tuş basılı tutulurken Windows olayı tekrarlar; ilk tekrar 1 saniyeye kadar gecikebilir.
const HOLD_GAP = 1100;
// İki dinleme yöntemi aynı basışı bildirebilir; tuş bırakıldıysa bu kısa süre dışındaki olay yeni basıştır.
const SAME_PRESS_GAP = 300;

// Süre son olaydan ölçülür: tuş basılı kaldıkça tekrarlar pencereyi uzatır, seçim ekranı açılıp kapanmaz.
function trigger(source) {
  if (paused) return;
  const now = Date.now();
  const gap = now - lastEvent;
  const wait = released ? SAME_PRESS_GAP : HOLD_GAP;
  lastEvent = now;
  if (gap < wait) return;
  released = false;
  log('kısayol tetiklendi:', source);
  capture.toggle();
}

function register(accel) {
  try {
    return !!globalShortcut.register(accel, () => trigger('globalShortcut')) && globalShortcut.isRegistered(accel);
  } catch {
    return false;
  }
}

// ---- Düşük seviyeli klavye kancası (bazı oyunlarda RegisterHotKey tuşu almaz) ----
const NAMED = {
  PrintScreen: 'PrintScreen', Space: 'Space', Return: 'Enter', Tab: 'Tab', Backspace: 'Backspace',
  Delete: 'Delete', Insert: 'Insert', Home: 'Home', End: 'End', PageUp: 'PageUp', PageDown: 'PageDown',
  Up: 'ArrowUp', Down: 'ArrowDown', Left: 'ArrowLeft', Right: 'ArrowRight', Scrolllock: 'ScrollLock',
  Capslock: 'CapsLock', '-': 'Minus', '=': 'Equal', '[': 'BracketLeft', ']': 'BracketRight',
  '\\': 'Backslash', ';': 'Semicolon', "'": 'Quote', ',': 'Comma', '.': 'Period', '/': 'Slash', '`': 'Backquote'
};

function hookSpec(accel, K) {
  const parts = accel.split('+');
  const key = parts.pop();
  let code;
  if (/^[A-Z]$/.test(key) || /^\d$/.test(key) || /^F\d{1,2}$/.test(key)) code = K[key];
  else if (/^num\d$/.test(key)) code = K['Numpad' + key.slice(3)];
  else code = K[NAMED[key]];
  if (code == null) return null;
  const m = new Set(parts);
  return {
    code,
    ctrl: m.has('Control') || m.has('CommandOrControl'),
    alt: m.has('Alt'),
    shift: m.has('Shift'),
    meta: m.has('Super')
  };
}

function loadHookModule() {
  try { return require('uiohook-napi'); }
  catch (e) { log('klavye kancası modülü yüklenemedi:', e.message); return null; }
}

function stopHook() {
  if (!hook) return;
  try {
    hook.mod.uIOhook.off('keydown', hook.handler);
    hook.mod.uIOhook.off('keyup', hook.upHandler);
  } catch { /* yoksay */ }
  hook = null;
}

// Dinleyiciyi kaldırmak yetmez: kanca Windows'ta kurulu kaldığı sürece anti-hile yazılımları onu görür.
function stopNativeHook() {
  if (!hookStarted) return;
  try { require('uiohook-napi').uIOhook.stop(); } catch { /* yoksay */ }
  hookStarted = false;
}

function canHook(accel) {
  if (!settings.get().lowLevelHook) return false;
  const mod = loadHookModule();
  return !!(mod && hookSpec(accel, mod.UiohookKey));
}

function startHook() {
  stopHook();
  if (!settings.get().lowLevelHook) { stopNativeHook(); return false; }
  const mod = loadHookModule();
  if (!mod) return false;
  const spec = hookSpec(settings.get().hotkey, mod.UiohookKey);
  if (!spec) { log('bu tuş için klavye kancası desteklenmiyor'); stopNativeHook(); return false; }
  const handler = (e) => {
    if (e.keycode === spec.code && !!e.ctrlKey === spec.ctrl && !!e.altKey === spec.alt &&
        !!e.shiftKey === spec.shift && !!e.metaKey === spec.meta) trigger('klavye kancası');
  };
  // Değiştirici tuşlar önce bırakılmış olabilir: yalnızca ana tuşa bakılır
  const upHandler = (e) => { if (e.keycode === spec.code) released = true; };
  try {
    mod.uIOhook.on('keydown', handler);
    mod.uIOhook.on('keyup', upHandler);
    if (!hookStarted) { mod.uIOhook.start(); hookStarted = true; }
    hook = { mod, handler, upHandler };
    return true;
  } catch (e) {
    mod.uIOhook.off('keydown', handler);
    mod.uIOhook.off('keyup', upHandler);
    log('klavye kancası başlatılamadı:', e.message);
    return false;
  }
}

function shutdown() {
  stopHook();
  stopNativeHook();
}

function setPaused(on) {
  paused = !!on;
}

// Kayıtlı kısayolu (yeniden) sisteme tanıtır. Odak hangi uygulamada olursa olsun çalışır.
function applyHotkey({ silent = false } = {}) {
  globalShortcut.unregisterAll();
  const accel = settings.get().hotkey;
  const reg = register(accel);
  const hooked = startHook();
  log('kısayol kaydı', { accel, globalShortcut: reg, klavyeKancasi: hooked });
  if (!reg && !hooked && !silent) {
    notifyImportant(
      'NooXSHOT',
      `"${hotkeyLabel(accel)}" kısayolu kaydedilemedi. Başka bir uygulama bu tuşu kullanıyor olabilir.` +
        (process.platform === 'win32'
          ? '\nWindows: Ayarlar > Erişilebilirlik > Klavye > "Ekran alıntısını açmak için Print Screen tuşunu kullan" seçeneğini kapatın.'
          : '')
    );
  }
  return reg || hooked;
}

function setHotkey(accel) {
  if (!isValidAccel(accel)) {
    return { ok: false, error: 'Tek başına harf veya rakam atanamaz. Ctrl, Alt ya da Shift ekleyin.' };
  }
  const prev = settings.get().hotkey;
  globalShortcut.unregisterAll();
  if (register(accel) || canHook(accel)) {
    settings.set({ hotkey: accel });
    startHook();
    return { ok: true, hotkey: accel, label: hotkeyLabel(accel) };
  }
  register(prev);
  return {
    ok: false,
    error: `"${hotkeyLabel(accel)}" kaydedilemedi; başka bir uygulama bu tuşu kullanıyor olabilir.`
  };
}

function resetHotkey() {
  return setHotkey(settings.DEFAULTS.hotkey);
}

// Bilgisayar açıldığında başlat (yalnızca paketlenmiş uygulamada anlamlı)
function applyAutoStart() {
  if (!app.isPackaged) return;
  // Yönetici görevi (Görev Zamanlayıcı) açılışı üstlendiğinde normal giriş kaldırılır; yoksa iki kez başlar
  const viaTask = process.platform === 'win32' && !!settings.get().runAsAdmin;
  app.setLoginItemSettings({ openAtLogin: !!settings.get().autoStart && !viaTask, args: ['--hidden'] });
}

module.exports = { hotkeyLabel, isValidAccel, applyHotkey, setHotkey, resetHotkey, applyAutoStart, setPaused, shutdown };
