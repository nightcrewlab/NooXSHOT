(() => {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const hk = $('#hk'), hkMsg = $('#hk-msg');
  let recording = false;

  // KeyboardEvent.code -> Electron accelerator anahtarı
  const NAMED = {
    PrintScreen: 'PrintScreen', Space: 'Space', Enter: 'Return', Tab: 'Tab', Backspace: 'Backspace',
    Delete: 'Delete', Insert: 'Insert', Home: 'Home', End: 'End', PageUp: 'PageUp', PageDown: 'PageDown',
    ArrowUp: 'Up', ArrowDown: 'Down', ArrowLeft: 'Left', ArrowRight: 'Right', ScrollLock: 'Scrolllock',
    CapsLock: 'Capslock', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Backslash: '\\',
    Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/', Backquote: '`'
  };
  const MODS = new Set(['ControlLeft', 'ControlRight', 'ShiftLeft', 'ShiftRight', 'AltLeft', 'AltRight', 'MetaLeft', 'MetaRight']);

  function codeToKey(code) {
    if (/^Key[A-Z]$/.test(code)) return code.slice(3);
    if (/^Digit\d$/.test(code)) return code.slice(5);
    if (/^F\d{1,2}$/.test(code)) return code;
    if (/^Numpad\d$/.test(code)) return 'num' + code.slice(6);
    return NAMED[code] || null;
  }

  const label = (accel) => accel.replace('CommandOrControl', 'Ctrl').replace('Control', 'Ctrl').replace('Super', 'Win').replace(/\+/g, ' + ');

  function msg(text, ok) {
    hkMsg.hidden = !text;
    hkMsg.textContent = text || '';
    hkMsg.className = 'msg' + (ok ? ' ok' : '');
  }

  async function finish(accel) {
    if (!recording) return;
    recording = false;
    window.removeEventListener('keydown', onKeyDown, true);
    window.removeEventListener('keyup', onKeyUp, true);
    hk.classList.remove('rec');
    await window.noox.hotkeyRecording(false);
    if (accel) {
      const r = await window.noox.setHotkey(accel);
      if (r.ok) msg('Kısayol kaydedildi: ' + r.label, true);
      else msg(r.error);
    }
    const s = await window.noox.getAll();
    hk.textContent = s.hotkeyLabel;
  }

  function commit(e) {
    const key = codeToKey(e.code);
    if (!key) { msg('Bu tuş kısayol olarak desteklenmiyor.'); return finish(null); }
    const mods = [];
    if (e.ctrlKey) mods.push('Control');
    if (e.altKey) mods.push('Alt');
    if (e.shiftKey) mods.push('Shift');
    if (e.metaKey) mods.push('Super');
    return finish([...mods, key].join('+'));
  }

  function onKeyDown(e) {
    e.preventDefault(); e.stopPropagation();
    if (e.code === 'Escape') return finish(null);
    if (MODS.has(e.code)) { // modifier'lar basılı tutulurken anlık göster
      const parts = [];
      if (e.ctrlKey) parts.push('Ctrl'); if (e.altKey) parts.push('Alt'); if (e.shiftKey) parts.push('Shift'); if (e.metaKey) parts.push('Win');
      hk.textContent = parts.join(' + ') + ' + …';
      return;
    }
    commit(e);
  }
  // Windows'ta PrintScreen çoğu zaman yalnızca keyup olarak gelir
  function onKeyUp(e) {
    if (e.code === 'PrintScreen') { e.preventDefault(); commit(e); }
  }

  hk.addEventListener('click', async () => {
    if (recording) return;
    recording = true; msg('');
    hk.classList.add('rec'); hk.textContent = 'Bir tuşa basın… (Esc: iptal)';
    await window.noox.hotkeyRecording(true); // global kısayolu geçici bırak ki tuş bize ulaşsın
    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('keyup', onKeyUp, true);
  });
  hk.addEventListener('blur', () => { if (recording) finish(null); });

  $('#hk-reset').addEventListener('click', async () => {
    const r = await window.noox.resetHotkey();
    if (r.ok) { hk.textContent = r.label; msg('Varsayılan kısayola dönüldü: ' + r.label, true); }
    else msg(r.error);
  });

  $('#auto').addEventListener('change', (e) => window.noox.setAutoStart(e.target.checked));
  $('#lang').addEventListener('change', (e) => window.noox.set({ ocrLang: e.target.value }));
  $('#tlang').addEventListener('change', (e) => window.noox.set({ translateLang: e.target.value }));

  // ---- Yönetici yetkisi ----
  const adminMsg = $('#admin-msg');
  const showAdminMsg = (t, ok) => { adminMsg.hidden = !t; adminMsg.textContent = t || ''; adminMsg.className = 'msg' + (ok ? ' ok' : ''); };
  function renderAdmin(st) {
    const sw = $('#admin'), btn = $('#admin-restart');
    if (!st.supported) {
      $('#admin-status').textContent = 'Yalnızca Windows\'ta kurulu uygulamada (npm run dist) kullanılabilir.';
      sw.disabled = true; btn.hidden = true; sw.checked = false;
      return;
    }
    sw.disabled = false; sw.checked = !!st.taskInstalled;
    $('#admin-status').textContent = (st.elevated ? 'Şu an: yönetici olarak çalışıyor.' : 'Şu an: normal yetkiyle çalışıyor.') +
      (st.taskInstalled ? ' Açılış görevi kurulu.' : '');
    btn.hidden = st.elevated || !st.taskInstalled;
  }
  $('#admin').addEventListener('change', async (e) => {
    const on = e.target.checked;
    showAdminMsg(on ? 'Windows onayı (UAC) bekleniyor…' : 'Windows onayı (UAC) bekleniyor…', true);
    e.target.disabled = true;
    const r = await window.noox.adminSet(on);
    e.target.disabled = false;
    renderAdmin(r.status);
    if (r.ok) {
      $('#auto').checked = on ? true : $('#auto').checked;
      $('#auto').disabled = on;
      showAdminMsg(on ? 'Açılışta yönetici olarak başlayacak. Hemen denemek için aşağıdaki bağlantıyla yeniden başlatın.' : 'Yönetici olarak başlatma kapatıldı.', true);
    } else showAdminMsg(r.error);
  });
  $('#admin-restart').addEventListener('click', async () => {
    const r = await window.noox.adminRestart();
    if (!r.ok) showAdminMsg(r.error);
  });

  $('#openup').addEventListener('change', (e) => window.noox.set({ openAfterUpload: e.target.checked }));
  $('#notify').addEventListener('change', (e) => window.noox.set({ notifications: e.target.checked }));
  $('#hook').addEventListener('change', (e) => window.noox.set({ lowLevelHook: e.target.checked }));
  $('#log').addEventListener('click', () => window.noox.revealLog());
  $('#allmon').addEventListener('change', (e) => window.noox.set({ allMonitors: e.target.checked }));
  $('#merge').addEventListener('change', (e) => window.noox.set({ mergeLines: e.target.checked }));
  $('#upload').addEventListener('change', (e) => window.noox.set({ uploadService: e.target.value }));
  $('#capture').addEventListener('click', () => window.noox.captureNow());

  (async () => {
    const s = await window.noox.getAll();
    hk.textContent = s.hotkeyLabel;
    $('#auto').checked = !!s.autoStart;
    $('#allmon').checked = s.allMonitors !== false;
    $('#hook').checked = s.lowLevelHook !== false;
    $('#openup').checked = s.openAfterUpload !== false;
    $('#notify').checked = s.notifications !== false;
    $('#tlang').value = s.translateLang || 'tr';
    $('#auto').disabled = !!s.runAsAdmin;
    renderAdmin(await window.noox.adminStatus());
    $('#merge').checked = !!s.mergeLines;
    $('#lang').value = s.ocrLang;
    $('#upload').value = s.uploadService;
    $('#ver').textContent = 'Sürüm ' + s.version;
    if (!s.packaged) $('#auto-note').textContent = 'Yalnızca kurulu (npm run dist) uygulamada etkili olur.';
  })();
})();
