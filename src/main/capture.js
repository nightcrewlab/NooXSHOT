'use strict';
const { BrowserWindow, desktopCapturer, screen } = require('electron');
const paths = require('./paths');
const settings = require('./settings');
const { notifyImportant } = require('./notify');
const { log } = require('./log');
const { boost } = require('./priority');
const i18n = require('./i18n');

let overlay = null;      // şu an kullanılan seçim penceresi
let init = null;
let starting = false;
let closing = false;
let spare = null;        // önceden yüklenmiş, gizli yedek pencere: { win, loaded }
let spareTimer = null;
let timing = null;       // gecikme ölçümü
let targetBounds = null; // seçim penceresinin kaplaması gereken sanal masaüstü
let lastClosed = 0;      // güncelleme, kullanıcı yeni işini bitirmişken araya girmesin

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const now = () => Date.now();

// ---------------------------------------------------------------- yedek pencere
// Pencere oluşturmak ve sayfayı yüklemek yüzlerce ms sürer (oyun açıkken daha uzun).
// Bu işi basış anından önceye alıp pencereyi gizli ve hazır bekletiyoruz.
function createWindow() {
  const win = new BrowserWindow({
    width: 800,
    height: 600,
    frame: false,
    show: false,
    resizable: false,
    movable: false,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    skipTaskbar: true,
    hasShadow: false,
    enableLargerThanScreen: true,
    backgroundColor: '#000000',
    webPreferences: {
      preload: paths.preload('overlay-preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      backgroundThrottling: false // gizliyken de hazır kalsın
    }
  });
  win.setMenu(null);
  win.setAlwaysOnTop(true, 'screen-saver');
  // Yükleme bitmeden pencere kapanırsa da çözülmeli; yoksa start() sonsuza dek "starting" durumunda kalır
  const loaded = new Promise((resolve) => {
    win.webContents.once('did-finish-load', () => resolve(true));
    win.webContents.once('did-fail-load', () => resolve(false));
    win.once('closed', () => resolve(false));
  });
  // Sayfa çökerse donmuş, tepki vermeyen tam ekran pencere kalmasın
  win.webContents.on('render-process-gone', (_e, details) => {
    log('seçim ekranı süreci kapandı', details.reason);
    if (!win.isDestroyed()) win.destroy();
  });
  win.loadFile(paths.renderer('overlay', 'overlay.html')).catch((e) => log('pencere yüklenemedi', String(e)));
  return { win, loaded };
}

function prewarm() {
  clearTimeout(spareTimer);
  if (spare && !spare.win.isDestroyed()) return;
  spare = createWindow();
  spare.loaded.then(() => boost());
}

// Kritik yolda olmasın diye kısa bir gecikmeyle hazırlanır
function prewarmLater(ms = 700) {
  clearTimeout(spareTimer);
  spareTimer = setTimeout(prewarm, ms);
}

function takeWindow() {
  let w = spare;
  spare = null;
  if (!w || w.win.isDestroyed()) {
    log('yedek pencere yoktu, yenisi oluşturuluyor');
    w = createWindow();
  }
  return w;
}

// ---------------------------------------------------------------- yakalama
// Hızlı yol: node-screenshots (Rust, napi-rs). İki ekranı ~40 ms'de alır; desktopCapturer ~450 ms.
// Çıktısı RGBA'dır. Yüklenemezse, ekran eşleşmezse ya da görüntü simsiyah gelirse eski yola düşülür.
let fastLib;
function fastModule() {
  if (fastLib === undefined) {
    try { fastLib = require('node-screenshots'); }
    catch (e) { fastLib = null; log('node-screenshots yüklenemedi', String(e)); }
  }
  return fastLib;
}

// Bazı tam ekran oyunlar/korumalı içerik GDI yakalamada siyah döner; seyrek örnekle anlaşılır
function looksBlack(buf) {
  const step = Math.max(4, Math.floor(buf.length / 4096) & ~3);
  for (let i = 0; i < buf.length; i += step) {
    if (buf[i] | buf[i + 1] | buf[i + 2]) return false;
  }
  return true;
}

async function grabFast(displays) {
  const mod = fastModule();
  if (!mod) return null;
  const monitors = mod.Monitor.all();
  const toPhys = (r) => (process.platform === 'win32' ? screen.dipToScreenRect(null, r) : r);
  const pairs = displays.map((d) => {
    const p = toPhys(d.bounds);
    const m = monitors.find((x) => Math.abs(x.x() - p.x) <= 2 && Math.abs(x.y() - p.y) <= 2);
    return { d, p, m };
  });
  if (pairs.some((x) => !x.m)) { log('hızlı yakalama: ekran eşleşmedi, eski yol'); return null; }
  const images = await Promise.all(pairs.map((x) => x.m.captureImage()));
  const raws = await Promise.all(images.map((im) => im.toRaw()));
  const shots = [];
  for (let i = 0; i < pairs.length; i++) {
    const { d, p } = pairs[i];
    const { width, height } = images[i];
    if (Math.abs(width - p.width) > 2 || Math.abs(height - p.height) > 2) {
      log('hızlı yakalama: boyut uyuşmadı, eski yol', { width, height, beklenen: p });
      return null;
    }
    if (looksBlack(raws[i])) { log('hızlı yakalama: görüntü siyah, eski yol'); return null; }
    shots.push({ bitmap: raws[i], format: 'rgba', width, height, bounds: d.bounds, scale: d.scaleFactor || 1 });
  }
  return shots;
}

async function grab(displays, all) {
  try {
    const shots = await grabFast(displays);
    if (shots) return shots;
  } catch (e) {
    log('hızlı yakalama hatası, eski yol', String(e));
  }
  return grabAll(displays, all);
}

// İlk yakalama sürücüyü hazırlarken yavaştır (~90 ms); açılışta bir kez boşa yapılır
function warmup() {
  const mod = fastModule();
  if (mod) mod.Monitor.all().forEach((m) => m.captureImage().catch(() => {}));
  else desktopCapturer.getSources({ types: ['screen'], thumbnailSize: { width: 1, height: 1 }, fetchWindowIcons: false }).catch(() => {});
}

// Eski yol: tüm monitörler tek getSources çağrısıyla alınır; kutu, her ekranın yerel çözünürlüğünden küçük olmaz.
async function grabAll(displays, all) {
  const px = (d, k) => Math.round(d.size[k] * (d.scaleFactor || 1));
  const box = {
    width: Math.max(...displays.map((d) => px(d, 'width'))),
    height: Math.max(...displays.map((d) => px(d, 'height')))
  };
  const sources = await desktopCapturer.getSources({ types: ['screen'], thumbnailSize: box, fetchWindowIcons: false });
  return displays.map((d) => {
    const idx = all.findIndex((x) => x.id === d.id);
    const src = sources.find((s) => s.display_id === String(d.id)) || sources[idx] || sources[0];
    if (!src || src.thumbnail.isEmpty()) throw new Error(i18n.t('capture.failed'));
    const size = src.thumbnail.getSize();
    // PNG sıkıştırma/çözme yerine ham piksel (BGRA): çok daha hızlı
    return { bitmap: src.thumbnail.toBitmap(), format: 'bgra', width: size.width, height: size.height, bounds: d.bounds, scale: d.scaleFactor || 1 };
  });
}

function unionOf(rects) {
  const l = Math.min(...rects.map((r) => r.x));
  const t = Math.min(...rects.map((r) => r.y));
  const r = Math.max(...rects.map((b) => b.x + b.width));
  const b = Math.max(...rects.map((c) => c.y + c.height));
  return { x: l, y: t, width: r - l, height: b - t };
}

// Ekranları dondurur ve seçim penceresini açar. Varsayılan: tüm monitörler tek pencerede.
async function start({ delay = 0 } = {}) {
  if (overlay || starting) return;
  starting = true;
  timing = { t0: now() };
  try {
    if (delay) await sleep(delay);
    timing.t0 = now();

    const all = screen.getAllDisplays();
    const cursor = screen.getCursorScreenPoint();
    const near = screen.getDisplayNearestPoint(cursor);
    const allMonitors = settings.get().allMonitors !== false;
    const displays = allMonitors ? all : [near];

    const shots = await grab(displays, all);
    timing.tGrab = now();

    const bounds = unionOf(shots.map((s) => s.bounds));
    init = {
      shots: shots.map((s) => ({
        bitmap: s.bitmap,
        format: s.format,
        width: s.width,
        height: s.height,
        rect: { x: s.bounds.x - bounds.x, y: s.bounds.y - bounds.y, w: s.bounds.width, h: s.bounds.height }
      })),
      scale: Math.max(...shots.map((s) => s.scale)),
      bounds,
      sentAt: 0,
      settings: settings.get(),
      lang: i18n.lang()
    };

    targetBounds = bounds;
    const w = takeWindow();
    overlay = w.win;
    overlay.on('closed', () => {
      overlay = null;
      init = null;
      closing = false;
      lastClosed = Date.now();
      prewarmLater(); // bir sonraki basış için yenisini hazırla
    });
    overlay.setBounds(bounds);
    const ok = await w.loaded;
    if (overlay !== w.win) return; // yüklenirken kısayolla iptal edildi
    if (!ok) throw new Error(i18n.t('capture.overlayFailed'));
    timing.tLoaded = now();
    init.sentAt = Date.now();
    overlay.webContents.send('overlay:init', init);
    init = null; // ham görüntüler bellekte tutulmasın
    timing.tSent = now();
  } catch (e) {
    log('yakalama hatası', String(e && e.stack ? e.stack : e));
    notifyImportant('NooXSHOT', e && e.message ? e.message : i18n.t('capture.genericError'));
    if (overlay && !overlay.isDestroyed()) overlay.destroy();
    overlay = null;
  } finally {
    starting = false;
  }
}

// Kapatmadan önce imleç normal ok şekline getirilir (tepsi simgesinde takılı imleç sorunu için).
function close() {
  if (!overlay || overlay.isDestroyed() || closing) return;
  closing = true;
  const win = overlay;
  const done = () => {
    if (!win.isDestroyed()) win.destroy();
  };
  try {
    win.webContents.insertCSS('*, *::before, *::after { cursor: default !important; }').catch(() => {});
    win.webContents
      .executeJavaScript("document.documentElement.style.cursor = document.body.style.cursor = 'default'")
      .catch(() => {});
    setTimeout(done, 90); // imleç değişiminin uygulanması için bir kare bekle
  } catch {
    done();
  }
}

// Kısayola ikinci kez basılırsa açık seçim ekranı iptal edilir.
function toggle() {
  if (overlay) close();
  else start();
}

// Pencereyi hedef boyuta getirir (karışık DPI'lı çoklu monitörde ilk deneme tutmayabilir),
// oyun gibi üstte duran pencerelerin önüne çıkmak için de öne alır.
function show() {
  if (!overlay || overlay.isDestroyed()) return;
  const target = targetBounds || overlay.getBounds();
  const tShow = now();
  let tries = 0;
  const fit = () => {
    if (!overlay || overlay.isDestroyed()) return;
    overlay.setBounds(target);
    overlay.setAlwaysOnTop(true, 'screen-saver');
    overlay.moveTop();
    overlay.focus();
    overlay.webContents.focus();
    const b = overlay.getBounds();
    const ok = Math.abs(b.width - target.width) <= 2 && Math.abs(b.height - target.height) <= 2 &&
      Math.abs(b.x - target.x) <= 2 && Math.abs(b.y - target.y) <= 2;
    if (!ok && ++tries < 5) setTimeout(fit, 80);
    else if (timing) {
      log('seçim ekranı gösterildi', {
        wanted: target, actual: b, tries, focused: overlay.isFocused(),
        ms: {
          yakalama: timing.tGrab - timing.t0,
          pencereHazir: timing.tLoaded - timing.tGrab,
          ekranaGonderme: timing.tSent - timing.tLoaded,
          renderer: tShow - timing.tSent,
          gosterme: now() - tShow,
          toplam: now() - timing.t0
        }
      });
      timing = null;
    }
  };
  overlay.show();
  fit();
  setTimeout(fit, 120);
}

const getOverlay = () => (overlay && !overlay.isDestroyed() ? overlay : null);

// Seçim ekranı açıksa ya da az önce kapandıysa kullanıcı meşgul sayılır (sessiz güncelleme bekler)
const isBusy = () => !!overlay || starting || Date.now() - lastClosed < 60 * 1000;

module.exports = { start, close, toggle, show, getOverlay, prewarm, prewarmLater, warmup, isBusy };
