(() => {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const hk = $('#hk'), hkMsg = $('#hk-msg');
  let recording = false;
  let lang = 'tr';
  let lastState = null; // ayarların son hâli (dil değişince yeniden çizmek için)
  let lastAdmin = null;
  let lastUpdate = null;
  const I = window.NooXI18n;
  const t = (key, vars) => I.t(lang, key, vars);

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
      if (r.ok) msg(t('settings.hotkeySaved', { key: r.label }), true);
      else msg(r.error);
    }
    const s = await window.noox.getAll();
    hk.textContent = s.hotkeyLabel;
  }

  function commit(e) {
    const key = codeToKey(e.code);
    if (!key) { msg(t('settings.hotkeyUnsupported')); return finish(null); }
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
    hk.classList.add('rec'); hk.textContent = t('settings.hotkeyPress');
    await window.noox.hotkeyRecording(true); // global kısayolu geçici bırak ki tuş bize ulaşsın
    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('keyup', onKeyUp, true);
  });
  hk.addEventListener('blur', () => { if (recording) finish(null); });

  $('#hk-reset').addEventListener('click', async () => {
    const r = await window.noox.resetHotkey();
    if (r.ok) { hk.textContent = r.label; msg(t('settings.hotkeyDefault', { key: r.label }), true); }
    else msg(r.error);
  });

  $('#auto').addEventListener('change', (e) => window.noox.setAutoStart(e.target.checked));
  $('#lang').addEventListener('change', (e) => window.noox.set({ ocrLang: e.target.value }));
  $('#tlang').addEventListener('change', (e) => window.noox.set({ translateLang: e.target.value }));

  // ---- Yönetici yetkisi ----
  const adminMsg = $('#admin-msg');
  const showAdminMsg = (t, ok) => { adminMsg.hidden = !t; adminMsg.textContent = t || ''; adminMsg.className = 'msg' + (ok ? ' ok' : ''); };
  function renderAdmin(st) {
    lastAdmin = st;
    const sw = $('#admin'), btn = $('#admin-restart');
    if (!st.supported) {
      $('#admin-status').textContent = t('settings.adminUnsupported');
      sw.disabled = true; btn.hidden = true; sw.checked = false;
      return;
    }
    sw.disabled = false; sw.checked = !!st.taskInstalled;
    $('#admin-status').textContent = t(st.elevated ? 'settings.adminElevated' : 'settings.adminNormal') +
      (st.taskInstalled ? t('settings.adminTask') : '');
    btn.hidden = st.elevated || !st.taskInstalled;
  }
  $('#admin').addEventListener('change', async (e) => {
    const on = e.target.checked;
    showAdminMsg(t('settings.adminWaiting'), true);
    e.target.disabled = true;
    const r = await window.noox.adminSet(on);
    e.target.disabled = false;
    renderAdmin(r.status);
    if (r.ok) {
      $('#auto').checked = on ? true : $('#auto').checked;
      $('#auto').disabled = on;
      showAdminMsg(t(on ? 'settings.adminOn' : 'settings.adminOff'), true);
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

  // ---- Dil ----
  // Metinler sayfa yenilenmeden değişir; açık mesajlar eski dilde kalmasın diye gizlenir
  function applyLang(next) {
    lang = next || lang;
    I.apply(lang);
    if (lastState) {
      $('#ver').textContent = t('settings.version', { version: lastState.version });
      $('#auto-note').textContent = lastState.packaged ? '' : t('settings.autostartDev');
    }
    if (lastAdmin) renderAdmin(lastAdmin);
    if (lastUpdate) renderUpdate(lastUpdate);
    msg('');
    showAdminMsg('');
  }
  $('#language').addEventListener('change', async (e) => {
    const r = await window.noox.set({ language: e.target.value });
    applyLang(r && r.lang);
  });

  // ---- Güncelleme ----
  function renderUpdate(u) {
    lastUpdate = u;
    const el = $('#up-status');
    const pct = u.percent ? u.percent + '%' : '';
    let text;
    switch (u.status) {
      case 'dev': text = t('update.dev'); break;
      case 'checking': text = t('update.checking'); break;
      case 'latest': text = t('update.latest'); break;
      case 'downloading': text = t('update.downloading', { version: u.version || '', percent: pct }).trim(); break;
      case 'ready': text = t(u.auto ? 'update.ready' : 'update.readyManual', { version: u.version }); break;
      case 'installing': text = t('update.installing', { version: u.version }); break;
      case 'error': text = t('update.error', { msg: u.error || '' }); break;
      default: text = t('update.idle');
    }
    if (u.checkedAt && (u.status === 'latest' || u.status === 'error')) {
      text += ' ' + t('update.checkedAt', { time: new Date(u.checkedAt).toLocaleTimeString(lang, { hour: '2-digit', minute: '2-digit' }) });
    }
    el.textContent = text;
    $('#up-check').hidden = u.status === 'dev' || u.status === 'ready' || u.status === 'installing';
    $('#up-check').disabled = u.status === 'checking' || u.status === 'downloading';
    $('#up-install').hidden = u.status !== 'ready';
  }
  $('#autoupdate').addEventListener('change', async (e) => {
    await window.noox.set({ autoUpdate: e.target.checked });
    renderUpdate({ ...(lastUpdate || {}), auto: e.target.checked });
  });
  $('#up-check').addEventListener('click', async () => renderUpdate(await window.noox.checkUpdate()));
  $('#up-install').addEventListener('click', () => window.noox.installUpdate());
  window.noox.onUpdateState((u) => renderUpdate({ ...u, auto: $('#autoupdate').checked }));

  (async () => {
    const s = await window.noox.getAll();
    lastState = s;
    lang = s.lang || 'tr';
    I.apply(lang);
    $('#language').value = s.language || 'auto';
    $('#autoupdate').checked = s.autoUpdate !== false;
    renderUpdate({ ...s.update, auto: s.autoUpdate !== false });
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
    $('#ver').textContent = t('settings.version', { version: s.version });
    if (!s.packaged) $('#auto-note').textContent = t('settings.autostartDev');
  })();
})();
