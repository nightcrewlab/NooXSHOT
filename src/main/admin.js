'use strict';
// Windows açılışında NooXSHOT'u yönetici yetkisiyle başlatır (Görev Zamanlayıcı ile).
// Oyun ya da başlatıcısı yönetici olarak çalışırken Windows, yetkisi düşük uygulamalara tuş iletmez.
// Görev bir kez UAC onayıyla oluşturulur; sonraki açılışlarda onay sorulmaz.
const { app } = require('electron');
const { spawn, spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const settings = require('./settings');
const { log } = require('./log');

const TASK = 'NooXSHOT';

const supported = () => process.platform === 'win32' && app.isPackaged;

function isElevated() {
  if (process.platform !== 'win32') return false;
  try { return spawnSync('fltmc', [], { windowsHide: true }).status === 0; } catch { return false; }
}

function taskInstalled() {
  if (!supported()) return false;
  try { return spawnSync('schtasks', ['/Query', '/TN', TASK], { windowsHide: true }).status === 0; } catch { return false; }
}

function status() {
  return { supported: supported(), elevated: isElevated(), taskInstalled: taskInstalled() };
}

const esc = (s) => String(s).replace(/[<>&"']/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' }[c]));

// Pilde de çalışsın, süre sınırı olmasın, oturum açılınca başlasın
function buildTaskXml(exe, user) {
  return `<?xml version="1.0" encoding="UTF-16"?>
<Task version="1.2" xmlns="http://schemas.microsoft.com/windows/2004/02/mit/task">
  <RegistrationInfo>
    <Description>NooXSHOT: Windows açılışında yönetici yetkisiyle başlat</Description>
  </RegistrationInfo>
  <Triggers>
    <LogonTrigger>
      <Enabled>true</Enabled>
      <UserId>${esc(user)}</UserId>
    </LogonTrigger>
  </Triggers>
  <Principals>
    <Principal id="Author">
      <UserId>${esc(user)}</UserId>
      <LogonType>InteractiveToken</LogonType>
      <RunLevel>HighestAvailable</RunLevel>
    </Principal>
  </Principals>
  <Settings>
    <MultipleInstancesPolicy>IgnoreNew</MultipleInstancesPolicy>
    <DisallowStartIfOnBatteries>false</DisallowStartIfOnBatteries>
    <StopIfGoingOnBatteries>false</StopIfGoingOnBatteries>
    <AllowHardTerminate>true</AllowHardTerminate>
    <StartWhenAvailable>false</StartWhenAvailable>
    <ExecutionTimeLimit>PT0S</ExecutionTimeLimit>
    <Priority>7</Priority>
    <Enabled>true</Enabled>
  </Settings>
  <Actions Context="Author">
    <Exec>
      <Command>${esc(exe)}</Command>
      <Arguments>--hidden</Arguments>
    </Exec>
  </Actions>
</Task>
`;
}

// UAC onayı isteyerek bir komut çalıştırır; onay reddedilirse false döner
function runElevated(file, args) {
  return new Promise((resolve) => {
    // Start-Process argümanları tırnaklamaz: boşluklu yollar (C:\Users\Ad Soyad\...) çift tırnağa alınır
    const list = args
      .map((a) => (/\s/.test(a) ? `"${a}"` : String(a)))
      .map((a) => `'${a.replace(/'/g, "''")}'`)
      .join(',');
    const ps = `Start-Process -FilePath '${file}' -ArgumentList ${list} -Verb RunAs -Wait -WindowStyle Hidden`;
    const child = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', ps], { windowsHide: true });
    child.on('error', () => resolve(false));
    child.on('close', (code) => resolve(code === 0));
  });
}

const UNSUPPORTED = { ok: false, error: 'Bu özellik yalnızca Windows\'ta kurulu uygulamada (npm run dist) kullanılabilir.' };

async function enable() {
  if (!supported()) return UNSUPPORTED;
  const xmlPath = path.join(os.tmpdir(), 'nooxshot-task.xml');
  const user = `${process.env.USERDOMAIN || os.hostname()}\\${os.userInfo().username}`;
  // schtasks XML dosyasını UTF-16 LE (BOM'lu) bekler
  fs.writeFileSync(xmlPath, Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from(buildTaskXml(process.execPath, user), 'utf16le')]));
  await runElevated('schtasks.exe', ['/Create', '/TN', TASK, '/XML', xmlPath, '/F']);
  fs.unlink(xmlPath, () => {});
  if (!taskInstalled()) {
    log('yönetici görevi oluşturulamadı (UAC reddedilmiş olabilir)');
    return { ok: false, error: 'Yönetici izni verilmedi ya da görev oluşturulamadı.' };
  }
  settings.set({ runAsAdmin: true, autoStart: true });
  log('yönetici başlatma görevi oluşturuldu', { exe: process.execPath, user });
  return { ok: true };
}

async function disable() {
  if (!supported()) return UNSUPPORTED;
  if (taskInstalled()) await runElevated('schtasks.exe', ['/Delete', '/TN', TASK, '/F']);
  if (taskInstalled()) return { ok: false, error: 'Görev silinemedi (yönetici izni verilmedi).' };
  settings.set({ runAsAdmin: false });
  log('yönetici başlatma görevi kaldırıldı');
  return { ok: true };
}

// Görevi çalıştırarak (UAC sormadan) yönetici yetkili yeni bir örnek başlatır, bu örneği kapatır
function restartElevated() {
  if (!supported()) return UNSUPPORTED;
  if (isElevated()) return { ok: false, error: 'NooXSHOT zaten yönetici olarak çalışıyor.' };
  if (!taskInstalled()) {
    return { ok: false, error: 'Önce "Windows açılışında yönetici olarak başlat" seçeneğini açın (bir kez onay gerekir).' };
  }
  spawn('cmd.exe', ['/c', `ping -n 3 127.0.0.1 >nul & schtasks /Run /TN ${TASK}`], { detached: true, stdio: 'ignore', windowsHide: true }).unref();
  log('yönetici olarak yeniden başlatılıyor');
  setTimeout(() => app.quit(), 200);
  return { ok: true };
}

module.exports = { status, enable, disable, restartElevated, buildTaskXml };
