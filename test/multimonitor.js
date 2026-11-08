// İki sahte monitörle (1x ve 1.5x ölçek) yakalama birleştirmesini doğrular.
// Kullanım: xvfb-run -s "-screen 0 2700x900x24" electron --no-sandbox test/multimonitor.js
const { app, screen, desktopCapturer, nativeImage, clipboard } = require('electron');
const path = require('path');
process.chdir(path.join(__dirname, '..'));
const settings = require('../src/main/settings');
const ipc = require('../src/main/ipc');
const capture = require('../src/main/capture');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (...a) => console.log('[mm]', ...a);

const D = [
  { id: 1, bounds: { x: 0, y: 0, width: 1280, height: 720 }, size: { width: 1280, height: 720 }, scaleFactor: 1 },
  { id: 2, bounds: { x: 1280, y: 0, width: 1280, height: 720 }, size: { width: 1280, height: 720 }, scaleFactor: 1.5 }
];
const solid = (w, h, [r, g, b]) => {
  const buf = Buffer.alloc(w * h * 4);
  for (let i = 0; i < w * h; i++) { buf[i * 4] = b; buf[i * 4 + 1] = g; buf[i * 4 + 2] = r; buf[i * 4 + 3] = 255; } // BGRA
  return nativeImage.createFromBitmap(buf, { width: w, height: h });
};
const stub = () => {
screen.getAllDisplays = () => D;
screen.getCursorScreenPoint = () => ({ x: 100, y: 100 });
screen.getDisplayNearestPoint = () => D[0];
desktopCapturer.getSources = async () =>
  D.map((d) => ({ display_id: String(d.id), thumbnail: solid(d.size.width * d.scaleFactor, d.size.height * d.scaleFactor, d.id === 1 ? [220, 30, 30] : [30, 60, 220]) }));
};

app.commandLine.appendSwitch('no-sandbox');
app.on('window-all-closed', () => {});
app.whenReady().then(async () => {
  stub();
  settings.load(); settings.set({ allMonitors: true }); ipc.register();
  capture.start();
  for (let i = 0; i < 40 && !(capture.getOverlay() && capture.getOverlay().isVisible()); i++) await sleep(250);
  const ov = capture.getOverlay(); if (!ov) { log('FAIL overlay yok'); app.exit(1); return; }
  const wc = ov.webContents;
  wc.on('console-message', (_e, _l, m) => log('console', m));
  log('overlay', JSON.stringify(ov.getBounds()), 'window.inner', await wc.executeJavaScript('innerWidth+"x"+innerHeight'));
  const mouse = (type, x, y) => wc.sendInputEvent({ type, x, y, button: 'left', clickCount: 1 });
  // Sınırı (x=1280) aşan seçim: 1000..1600 x 100..400  => 600x300 DIP
  mouse('mouseDown', 1000, 100); mouse('mouseMove', 1300, 250); mouse('mouseMove', 1600, 400); mouse('mouseUp', 1600, 400);
  await sleep(300);
  log('badge', await wc.executeJavaScript(`document.querySelector('#badge').textContent`));
  await wc.executeJavaScript(`[...document.querySelectorAll('#bar .btn')].find(b=>b.textContent.trim()==='Kopyala').click()`);
  await sleep(1200);
  const items = await clipboard.read();
  const it = items.find((i) => i.types.includes('image/png'));
  const png = Buffer.from(await (await it.getType('image/png')).arrayBuffer());
  const img = nativeImage.createFromBuffer(png); const sz = img.getSize();
  const bmp = img.toBitmap(); // BGRA
  const px = (x, y) => { const o = (y * sz.width + x) * 4; return [bmp[o + 2], bmp[o + 1], bmp[o]]; };
  log('çıktı boyutu', JSON.stringify(sz), '(beklenen 900x450 = 600x300 * 1.5)');
  log('sol parça (x=100)', JSON.stringify(px(100, 200)), 'sağ parça (x=800)', JSON.stringify(px(800, 200)));
  const boundary = Math.round((1280 - 1000) * 1.5);
  log('sınır çevresi', JSON.stringify(px(boundary - 3, 200)), JSON.stringify(px(boundary + 3, 200)), 'sınır x =', boundary);
  app.exit(0);
}).catch((e) => { console.log('[mm] HATA', e && e.stack ? e.stack : e); app.exit(1); });
