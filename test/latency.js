// Gecikme ölçümü + renk doğrulama: electron test/latency.js
const { app, BrowserWindow, screen } = require('electron');
const path = require('path');
const fs = require('fs');
process.chdir(path.join(__dirname, '..'));
const settings = require('../src/main/settings');
const ipc = require('../src/main/ipc');
const capture = require('../src/main/capture');
const logFile = require('../src/main/log').file;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

app.whenReady().then(async () => {
  settings.load();
  ipc.register();
  const d = screen.getPrimaryDisplay();
  // Bilinen renk: sol üstte saf kırmızı kare (R=255,G=0,B=0)
  const back = new BrowserWindow({ x: d.bounds.x, y: d.bounds.y, width: 300, height: 300, frame: false, show: true, backgroundColor: '#ff0000', alwaysOnTop: true });
  await back.loadURL('data:text/html,<body style="margin:0;background:#ff0000"></body>');
  capture.warmup();
  capture.prewarm();
  await sleep(1500);
  const start = fs.existsSync(logFile()) ? fs.statSync(logFile()).size : 0;
  for (let i = 0; i < 5; i++) {
    const t = Date.now();
    capture.start();
    while (!(capture.getOverlay() && capture.getOverlay().isVisible())) await sleep(5);
    await sleep(300);
    const ov = capture.getOverlay();
    const px = await ov.webContents.executeJavaScript(`(()=>{const c=document.querySelector('canvas');const r=c.getBoundingClientRect();const x=Math.round((${d.bounds.x}-window.screenX+150)*(c.width/r.width));return [...c.getContext('2d').getImageData(x,150,1,1).data]})()`).catch((e) => String(e));
    console.log(`[lat] #${i} görünene kadar ~${Date.now() - t - 0}ms (300ms bekleme hariç değil), kırmızı kare pikseli=${px}`);
    capture.close();
    await sleep(1500);
  }
  const txt = fs.readFileSync(logFile(), 'utf8').slice(start);
  txt.split('\n').filter((l) => /gösterildi|hızlı yakalama|node-screenshots/.test(l)).forEach((l) => console.log('[lat]', l.replace(/.*"ms":/, 'ms:').slice(0, 220)));
  app.quit();
});
