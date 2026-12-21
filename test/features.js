// Yeni özellikleri doğrular: bulanıklaştırma, renk seçici, OCR çeviri, yönetici görev XML'i
const { app, BrowserWindow, screen, clipboard, shell, nativeImage } = require('electron');
const path = require('path'); const fs = require('fs');
process.chdir(path.join(__dirname, '..'));
const settings = require('../src/main/settings');
const ipc = require('../src/main/ipc');
const capture = require('../src/main/capture');
const ocr = require('../src/main/ocr');
const admin = require('../src/main/admin');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (...a) => console.log('[ft]', ...a);
const opened = [];
shell.openExternal = async (u) => { opened.push(u); };
app.commandLine.appendSwitch('no-sandbox');

app.whenReady().then(async () => {
  settings.load(); settings.set({ language: 'tr', translateLang: 'tr', mergeLines: false }); ipc.register();
  const d = screen.getPrimaryDisplay();
  const back = new BrowserWindow({ x: 0, y: 0, width: d.bounds.width, height: d.bounds.height, frame: false, show: true, backgroundColor: '#fff' });
  await back.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(`<body style="margin:0;background:#fff;font:34px sans-serif;color:#111">
    <div style="position:absolute;left:120px;top:100px">Merhaba dünya, bu bir deneme metnidir.<br>Ekran görüntüsü alma aracı NooXSHOT<br>Hello world second line</div>
    <div style="position:absolute;left:700px;top:420px;width:300px;height:160px;background:#2b6cff;color:#fff;padding:20px">Mavi kutu</div></body>`));
  await sleep(600);

  const open = async () => {
    capture.start();
    for (let i = 0; i < 60 && !(capture.getOverlay() && capture.getOverlay().isVisible()); i++) await sleep(250);
    const wc = capture.getOverlay().webContents; await sleep(400);
    const m = (t, x, y) => wc.sendInputEvent({ type: t, x, y, button: 'left', clickCount: 1 });
    const js = (c) => wc.executeJavaScript(c);
    m('mouseDown', 100, 80); m('mouseMove', 400, 300); m('mouseMove', 1020, 600); m('mouseUp', 1020, 600); await sleep(300);
    const tool = (title) => js(`[...document.querySelectorAll('#tools .btn')].find(b=>b.title.startsWith(${JSON.stringify(title)})).click()`);
    return { wc, m, js, tool };
  };

  // ---------- 1) Bulanıklaştırma ----------
  let { m, js, tool } = await open();
  await tool('Bulanıklaştır');
  m('mouseDown', 110, 98); for (let x = 200; x <= 770; x += 100) m('mouseMove', x, 120); m('mouseMove', 770, 140); m('mouseUp', 770, 140); await sleep(200);
  await js(`[...document.querySelectorAll('#bar .btn')].find(b=>b.textContent.trim()==='Kopyala').click()`); await sleep(1200);
  const it = (await clipboard.read()).find((i) => i.types.includes('image/png'));
  const png = Buffer.from(await (await it.getType('image/png')).arrayBuffer());
  fs.mkdirSync('/tmp/ft', { recursive: true }); fs.writeFileSync('/tmp/ft/blur.png', png);
  const res = await ocr.recognize(png);
  const all = res.lines.map((l) => l.text).join(' | ');
  log('blur sonrası OCR:', all);
  log('1. satır gizlendi mi:', !/Merhaba|deneme/i.test(all), '| 2. ve 3. satır duruyor mu:', /NooXSHOT/.test(all) && /Hello/.test(all));

  // ---------- 2) Renk seçici ----------
  ({ m, js, tool } = await open());
  await tool('Renk seçici');
  m('mouseMove', 800, 500); await sleep(250);
  log('loupe:', JSON.stringify(await js(`document.querySelector('#picker b').textContent + ' ' + document.querySelector('#picker small').textContent + ' görünür=' + (getComputedStyle(document.querySelector('#picker')).display)`)));
  m('mouseDown', 800, 500); m('mouseUp', 800, 500); await sleep(400);
  log('pano (HEX):', await clipboard.readText(), '(beklenen #2B6CFF)');
  m('mouseMove', 300, 300); await sleep(150); // beyaz zemin
  m('mouseDown', 300, 500); m('mouseUp', 300, 500); await sleep(300);
  log('pano (beyaz):', await clipboard.readText(), '(beklenen #FFFFFF)');

  // ---------- 3) OCR çeviri ----------
  await js(`document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}))`); // picker -> taşı
  await js(`window.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}))`);
  await sleep(300);
  await js(`[...document.querySelectorAll('#bar .btn')].find(b=>b.textContent.trim()==='OCR').click()`);
  for (let i = 0; i < 60; i++) { await sleep(500); if (await js(`document.querySelectorAll('.ocr-line').length`)) break; }
  await js(`document.querySelector('#ocrbar .switch input').checked && document.querySelector('#ocrbar .switch input').click()`); // birleştirme kapalı
  await js(`[...document.querySelectorAll('#ocrbar .btn')].find(b=>b.textContent.includes('Çevir')).click()`); await sleep(1200);
  log('çeviri bağlantısı:', decodeURIComponent(opened[opened.length - 1] || 'YOK').slice(0, 130));
  log('çeviri sonrası seçim ekranı kapandı mı:', !capture.getOverlay());

  // uzun metin: panoya kopyalama yolu
  const longText = 'Bu uzun bir deneme cümlesidir. '.repeat(120);
  const before = opened.length;
  const r = await require('electron').ipcMain._invokeHandlers.get('text:translate')({}, longText);
  log('uzun metin:', JSON.stringify(r), '| açılan:', opened[before], '| panoda uzunluk:', (await clipboard.readText()).length);

  // ---------- 4) Yönetici görev XML'i ----------
  const xml = admin.buildTaskXml('C:\\Users\\Deneme & Co\\AppData\\Local\\Programs\\NooXSHOT\\NooXSHOT.exe', 'DESKTOP-ABC\\noox');
  fs.writeFileSync('/tmp/ft/task.xml', xml);
  log('admin.status (Linux):', JSON.stringify(admin.status()));
  log('admin.enable (Linux):', JSON.stringify(await admin.enable()));
  log('admin.restart (Linux):', JSON.stringify(admin.restartElevated()));
  app.exit(0);
}).catch((e) => { console.log('[ft] HATA', e && e.stack ? e.stack : e); app.exit(1); });
