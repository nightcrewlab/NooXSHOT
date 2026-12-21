// Geliştirme amaçlı duman testi: electron test/smoke.js
const { app, BrowserWindow, screen, clipboard } = require('electron');
const path = require('path');
const fs = require('fs');
process.chdir(path.join(__dirname, '..'));
const settings = require('../src/main/settings');
const ipc = require('../src/main/ipc');
const capture = require('../src/main/capture');

const out = process.env.SMOKE_OUT || '/tmp/smoke';
fs.mkdirSync(out, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (...a) => console.log('[smoke]', ...a);

app.commandLine.appendSwitch('no-sandbox');
app.whenReady().then(async () => {
  settings.load();
  settings.set({ language: 'tr' }); // testler Türkçe metinleri arar
  ipc.register();

  // Ekranda yakalanacak içerik: Türkçe metin
  const d = screen.getPrimaryDisplay();
  const back = new BrowserWindow({ x: 0, y: 0, width: d.bounds.width, height: d.bounds.height, frame: false, show: true, backgroundColor: '#ffffff' });
  await back.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(`<body style="margin:0;background:#fff;font:34px sans-serif;color:#111">
    <div style="position:absolute;left:120px;top:100px">Merhaba dünya, bu bir deneme metnidir.<br>Ekran görüntüsü alma aracı NooXSHOT<br>Hello world second line</div>
    <div style="position:absolute;left:700px;top:420px;width:300px;height:160px;background:#2b6cff;color:#fff;padding:20px">Mavi kutu</div></body>`));
  await sleep(600);

  const ov = () => capture.getOverlay();
  capture.start();
  for (let i = 0; i < 60 && !(ov() && ov().isVisible()); i++) await sleep(250);
  if (!ov()) { log('FAIL: overlay açılmadı'); app.exit(1); return; }
  const wc = ov().webContents;
  wc.on('console-message', (_e, level, message) => log('overlay console', level, message));
  log('overlay bounds', JSON.stringify(ov().getBounds()));
  await sleep(500);
  const shot = async (name) => { const img = await wc.capturePage(); fs.writeFileSync(path.join(out, name), img.toPNG()); log('saved', name); };
  const mouse = (type, x, y) => wc.sendInputEvent({ type, x, y, button: 'left', clickCount: 1 });
  const js = (code) => wc.executeJavaScript(code);

  await shot('1-initial.png');

  // Seçim: metin + mavi kutu
  mouse('mouseDown', 100, 80); mouse('mouseMove', 300, 200); mouse('mouseMove', 900, 400); mouse('mouseMove', 1020, 600); mouse('mouseUp', 1020, 600);
  await sleep(300);
  await shot('2-selected.png');
  log('panels visible', await js(`[...document.querySelectorAll('.panel')].map(p=>p.id+':'+!p.hidden).join(',')`));

  // Kalem + dikdörtgen + ok
  await js(`document.querySelector('#tools .btn:nth-child(2)').click()`);
  mouse('mouseDown', 150, 300); mouse('mouseMove', 200, 340); mouse('mouseMove', 260, 310); mouse('mouseMove', 330, 350); mouse('mouseUp', 330, 350);
  await js(`document.querySelector('#tools .btn:nth-child(6)').click()`);
  mouse('mouseDown', 400, 280); mouse('mouseMove', 500, 330); mouse('mouseMove', 560, 380); mouse('mouseUp', 560, 380);
  await js(`document.querySelector('#tools .btn:nth-child(5)').click()`);
  mouse('mouseDown', 620, 300); mouse('mouseMove', 700, 380); mouse('mouseMove', 760, 430); mouse('mouseUp', 760, 430);

  // İki metin kutusu
  await js(`document.querySelector('#tools .btn:nth-child(9)').click()`);
  mouse('mouseDown', 150, 420); mouse('mouseUp', 150, 420);
  await sleep(150);
  await js(`document.querySelector('#editor').textContent='Birinci metin'`);
  mouse('mouseDown', 400, 500); mouse('mouseUp', 400, 500);   // ilkini commit eder, ikinciyi açar
  await sleep(150);
  await js(`document.querySelector('#editor').textContent='İkinci kutu\\nçok satırlı'`);
  mouse('mouseDown', 900, 150); mouse('mouseUp', 900, 150);   // ikincisini commit + boş üçüncü
  await sleep(150);
  mouse('mouseDown', 880, 520); mouse('mouseUp', 880, 520);
  await sleep(200);
  log('items', await js(`(()=>{try{return 'ok'}catch(e){return e.message}})()`));
  await shot('3-annotated.png');

  // Dışa aktarma boyutu doğrulama (renderer içinde)
  const exp = await js(`(async()=>{const c=document.createElement('canvas');return document.querySelector('#badge').textContent})()`);
  log('badge', exp);

  // OCR
  await js(`[...document.querySelectorAll('#bar .btn')].find(b=>b.textContent.trim()==='OCR').click()`);
  for (let i = 0; i < 60; i++) { await sleep(500); const n = await js(`document.querySelectorAll('.ocr-line').length`); if (n) break; }
  await sleep(300);
  log('ocr lines', await js(`[...document.querySelectorAll('.ocr-line')].map(l=>l.textContent).join(' | ')`));
  await shot('4-ocr.png');

  // Tümünü kopyala (birleştirme kapalı / açık)
  await js(`[...document.querySelectorAll('#ocrbar .btn')].find(b=>b.textContent.includes('Tümünü')).click()`);
  await sleep(300);
  log('clipboard (merge off):', JSON.stringify(await clipboard.readText()));
  await js(`document.querySelector('#ocrbar .switch input').click()`);
  await js(`[...document.querySelectorAll('#ocrbar .btn')].find(b=>b.textContent.includes('Tümünü')).click()`);
  await sleep(300);
  log('clipboard (merge on):', JSON.stringify(await clipboard.readText()));

  // Seçili metin (ilk satır üzerinde seçim)
  await js(`(()=>{const l=document.querySelector('.ocr-line');const r=document.createRange();r.selectNodeContents(l);const s=getSelection();s.removeAllRanges();s.addRange(r);})()`);
  await js(`[...document.querySelectorAll('#ocrbar .btn')].find(b=>b.textContent.includes('Seçileni')).click()`);
  await sleep(300);
  log('clipboard (selection):', JSON.stringify(await clipboard.readText()));

  // OCR'dan çık ve görüntüyü kopyala
  await js(`[...document.querySelectorAll('#ocrbar .btn')].find(b=>b.title.startsWith('OCR’dan')).click()`);
  await sleep(200);
  await js(`[...document.querySelectorAll('#bar .btn')].find(b=>b.textContent.trim()==='Kopyala').click()`);
  await sleep(800);
  const items = await clipboard.read();
  const types = items.flatMap((i) => i.types);
  log('clipboard types', JSON.stringify(types));
  const it = items.find((i) => i.types.includes('image/png'));
  if (it) { const b = Buffer.from(await (await it.getType('image/png')).arrayBuffer()); fs.writeFileSync(path.join(out, '5-copied.png'), b); log('clipboard image bytes', b.length); }
  log('overlay closed after copy:', !ov());

  log('DONE');
  app.exit(0);
}).catch((e) => { console.error('SMOKE ERROR', e); app.exit(1); });
