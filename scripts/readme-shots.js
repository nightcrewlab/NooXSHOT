// README için ekran görüntüleri üretir (gerçek uygulama kodu, gerçek pencereler).
// Kullanım (Linux, sanal ekran):
//   xvfb-run -a -s "-screen 0 1600x900x24" npx electron --no-sandbox scripts/readme-shots.js
// Çıktı: docs/screenshots/*.png   Dil: SHOTS_LANG=en (varsayılan) ya da tr
const { app, BrowserWindow, screen } = require('electron');
const path = require('path');
const fs = require('fs');
process.chdir(path.join(__dirname, '..'));

const LANG = process.env.SHOTS_LANG || 'en';
const OUT = path.resolve(process.env.SHOTS_OUT || 'docs/screenshots');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (...a) => console.log('[shots]', ...a);

app.setVersion(require('../package.json').version);
app.disableHardwareAcceleration();
app.commandLine.appendSwitch('no-sandbox');
app.commandLine.appendSwitch('force-device-scale-factor', '1');
// Ayarlar geliştirici makinesindekileri ezmesin
app.setPath('userData', path.join(require('os').tmpdir(), 'nooxshot-readme-shots'));

const BACKDROP = `<!doctype html><meta charset="utf-8"><body style="margin:0;height:100vh;overflow:hidden;
  font-family:'Segoe UI',Inter,'DejaVu Sans',sans-serif;background:linear-gradient(135deg,#1b1f3b 0%,#2a1747 55%,#0f2b3d 100%);color:#e8eaf2">
  <div style="position:absolute;left:90px;top:70px;width:760px;background:#f7f8fc;color:#1a1d29;border-radius:14px;
    box-shadow:0 30px 80px rgba(0,0,0,.45);overflow:hidden">
    <div style="height:38px;background:#e9ecf5;display:flex;align-items:center;gap:8px;padding:0 14px">
      <i style="width:12px;height:12px;border-radius:50%;background:#ff5f57"></i><i style="width:12px;height:12px;border-radius:50%;background:#febc2e"></i>
      <i style="width:12px;height:12px;border-radius:50%;background:#28c840"></i>
      <span style="margin-left:14px;font-size:13px;color:#667">release-notes.md</span></div>
    <div style="padding:26px 34px 30px">
      <div style="font-size:30px;font-weight:700;margin-bottom:12px">Release notes — v2.4</div>
      <div style="font-size:21px;line-height:1.6">
        Faster startup and lower memory use.<br>
        New dark theme for every window.<br>
        Fixed a crash when the network drops.<br>
        Login: admin@example.com &nbsp; Password: hunter2-secret
      </div>
      <div style="display:flex;gap:14px;margin-top:22px">
        <div style="flex:1;height:90px;border-radius:12px;background:#5b8cff"></div>
        <div style="flex:1;height:90px;border-radius:12px;background:#7c5cff"></div>
        <div style="flex:1;height:90px;border-radius:12px;background:#22d3ee"></div>
        <div style="flex:1;height:90px;border-radius:12px;background:#ff3b5c"></div>
      </div>
    </div>
  </div>
  <div style="position:absolute;left:930px;top:110px;width:560px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12);
    border-radius:16px;padding:26px 30px;backdrop-filter:blur(6px)">
    <div style="font-size:14px;letter-spacing:2px;color:#22d3ee;font-weight:700">WEEKLY STATS</div>
    <div style="font-size:54px;font-weight:800;margin:6px 0">12,480</div>
    <div style="font-size:18px;color:#aab">active users this week</div>
    <svg width="500" height="150" style="margin-top:18px"><polyline fill="none" stroke="#7c5cff" stroke-width="5" stroke-linecap="round"
      points="0,120 70,100 140,110 210,70 280,80 350,40 420,55 500,15"/></svg>
  </div>
</body>`;

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const settings = require('../src/main/settings');
  settings.load();
  settings.set({ language: LANG, translateLang: LANG === 'tr' ? 'en' : 'tr', ocrLang: 'eng', color: '#ff3b5c', strokeSize: 4, fontSize: 26, mergeLines: false });
  require('../src/main/ipc').register();
  const capture = require('../src/main/capture');
  const settingsWindow = require('../src/main/settingsWindow');

  const d = screen.getPrimaryDisplay();
  const back = new BrowserWindow({ x: 0, y: 0, width: d.bounds.width, height: d.bounds.height, frame: false, show: true, backgroundColor: '#1b1f3b' });
  await back.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(BACKDROP));
  await sleep(900);

  // ---- Seçim ekranı
  capture.start();
  for (let i = 0; i < 80 && !(capture.getOverlay() && capture.getOverlay().isVisible()); i++) await sleep(200);
  const ov = capture.getOverlay();
  if (!ov) throw new Error('overlay açılmadı');
  const wc = ov.webContents;
  wc.on('console-message', (e) => log('overlay:', e.message || ''));
  await sleep(600);
  const js = (c) => wc.executeJavaScript(c);
  const m = (type, x, y) => wc.sendInputEvent({ type, x, y, button: 'left', clickCount: 1 });
  const drag = async (pts) => {
    m('mouseDown', pts[0][0], pts[0][1]);
    for (const [x, y] of pts.slice(1)) { m('mouseMove', x, y); await sleep(16); }
    const [x, y] = pts[pts.length - 1];
    m('mouseUp', x, y); await sleep(120);
  };
  const tool = (n) => js(`document.querySelector('#tools .btn:nth-child(${n})').click()`);
  const save = async (name, rect) => {
    await sleep(350);
    const img = await wc.capturePage(rect);
    fs.writeFileSync(path.join(OUT, name), img.toPNG());
    log('kaydedildi', name);
  };

  await save('overlay-start.png');

  // Alan seç: not penceresi + grafik
  await drag([[70, 50], [400, 300], [900, 520], [1515, 560]]);
  await sleep(300);
  await save('select.png');

  // Açıklamalar: dikdörtgen, ok, fosforlu, metin, bulanıklaştırma
  await tool(6); await drag([[114, 132], [300, 150], [450, 176]]);                 // başlığın etrafına dikdörtgen
  await tool(5); await drag([[1080, 420], [1150, 330], [1200, 260]]);              // grafiğe ok
  await tool(3); await drag([[126, 233], [300, 233], [468, 233]]);                 // fosforlu kalem
  await tool(8); await drag([[528, 284], [600, 300], [684, 316]]);                 // şifreyi bulanıklaştır
  await tool(9); m('mouseDown', 960, 470); m('mouseUp', 960, 470); await sleep(200);
  await js(`(() => { const e = document.querySelector('#editor'); e.textContent = ${JSON.stringify(LANG === 'tr' ? 'Rekor hafta!' : 'Record week!')}; e.dispatchEvent(new Event('input')); })()`);
  m('mouseDown', 1400, 520); m('mouseUp', 1400, 520); await sleep(150);          // metni bitir
  await tool(1);
  await save('annotate.png');

  // Renk seçici
  await tool(10);
  m('mouseMove', 560, 395); await sleep(250);
  await save('color-picker.png', { x: 360, y: 250, width: 520, height: 340 });
  await tool(1);

  // OCR: yalnızca metin alanı
  await js(`document.querySelector('#tools .btn:nth-last-child(1)').click()`); // seçimi sıfırla
  await sleep(200);
  for (let i = 0; i < 12; i++) { await js(`document.querySelector('#tools .btn:nth-last-child(4)')?.click()`); } // geri al (güvenlik için)
  await sleep(200);
  await drag([[108, 122], [500, 250], [860, 322]]);
  await sleep(250);
  await js(`[...document.querySelectorAll('#bar .btn')].find(b => b.textContent.trim() === 'OCR').click()`);
  for (let i = 0; i < 90; i++) { await sleep(500); if (await js(`document.querySelectorAll('.ocr-line').length`)) break; }
  await sleep(500);
  log('ocr', await js(`[...document.querySelectorAll('.ocr-line')].map(l => l.textContent).join(' | ')`));
  // İlk iki satırı seçili göster
  await js(`(() => { const ls = document.querySelectorAll('.ocr-line'); if (ls.length > 1) { const r = document.createRange(); r.setStart(ls[0].firstChild, 0); r.setEnd(ls[1].firstChild, ls[1].textContent.length); const s = getSelection(); s.removeAllRanges(); s.addRange(r); } })()`);
  await save('ocr.png');
  capture.close();
  await sleep(400);

  // ---- Ayarlar penceresi
  back.hide();
  settingsWindow.open();
  await sleep(1500);
  const sw = BrowserWindow.getAllWindows().find((w) => w !== back && w.isVisible() && w.webContents.getURL().includes('settings.html'));
  if (sw) {
    sw.setSize(560, 1000);
    await sleep(700);
    const full = await sw.webContents.capturePage();
    fs.writeFileSync(path.join(OUT, 'settings.png'), full.toPNG());
    log('kaydedildi settings.png', JSON.stringify(full.getSize()));
    // Alt kısım: güncelleme kartı
    await sw.webContents.executeJavaScript(`window.scrollTo(0, document.body.scrollHeight)`);
    await sleep(400);
    const bottom = await sw.webContents.capturePage();
    fs.writeFileSync(path.join(OUT, 'settings-bottom.png'), bottom.toPNG());
    log('kaydedildi settings-bottom.png');
  } else log('ayarlar penceresi bulunamadı');

  app.exit(0);
}

app.whenReady().then(() => main().catch((e) => { console.error('[shots] HATA', e); app.exit(1); }));
