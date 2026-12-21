(() => {
  'use strict';

  const $ = (s) => document.querySelector(s);
  const bgEl = $('#bg'), selEl = $('#sel'), clipEl = $('#clip'), annEl = $('#ann'), ocrLayer = $('#ocr-layer');
  const badge = $('#badge'), toolsEl = $('#tools'), barEl = $('#bar'), ocrBar = $('#ocrbar');
  const editor = $('#editor'), toastEl = $('#toast'), busyEl = $('#busy'), busyText = $('#busy-text');
  const actx = annEl.getContext('2d');
  // Dil, ana süreçten yakalama verisiyle gelir (pencere önceden hazırlandığı için açılışta uygulanır)
  const I = window.NooXI18n;
  let lang = 'tr';
  const t = (key, vars) => I.t(lang, key, vars);
  const tr = t; // yerel 't' değişkeni olan fonksiyonlar için
  let dpr = window.devicePixelRatio || 1; // pencere hazır beklerken başka monitörde olabilir; init'te güncellenir

  // ---------------------------------------------------------------- ikonlar
  const ICONS = {
    cursor: '<path d="M4 4l7.07 17 2.51-7.39L21 11.07z"/>',
    pencil: '<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/>',
    marker: '<path d="m9 11-6 6v3h9l3-3"/><path d="m22 12-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4"/>',
    line: '<path d="M5 19 19 5"/>',
    arrow: '<path d="M7 17 17 7"/><path d="M8 7h9v9"/>',
    square: '<rect x="3" y="3" width="18" height="18" rx="2"/>',
    circle: '<circle cx="12" cy="12" r="9"/>',
    type: '<path d="M4 7V4h16v3"/><path d="M9 20h6"/><path d="M12 4v16"/>',
    undo: '<path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/>',
    redo: '<path d="M21 7v6h-6"/><path d="M3 17a9 9 0 0 1 9-9 9 9 0 0 1 6 2.3L21 13"/>',
    reset: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
    scan: '<path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><path d="M7 8h8"/><path d="M7 12h10"/><path d="M7 16h6"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    upload: '<path d="M4 14.9A7 7 0 1 1 15.7 8h1.8a4.5 4.5 0 0 1 2.5 8.2"/><path d="M12 12v9"/><path d="m16 16-4-4-4 4"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
    copy: '<rect x="8" y="8" width="14" height="14" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
    grid: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>',
    pipette: '<path d="m2 22 1-1h3l9-9"/><path d="M3 21v-3l9-9"/><path d="m15 6 3.4-3.4a2.1 2.1 0 1 1 3 3L18 9l.4.4a2.1 2.1 0 1 1-3 3l-3.8-3.8a2.1 2.1 0 1 1 3-3l.4.4Z"/>',
    translate: '<path d="m5 8 6 6"/><path d="m4 14 6-6 2-3"/><path d="M2 5h12"/><path d="M7 2h1"/><path d="m22 22-5-10-5 10"/><path d="M14 18h6"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>'
  };
  const svg = (n) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONS[n]}</svg>`;

  const TOOLS = [
    ['move', 'cursor', 'ov.tool.move'],
    ['pen', 'pencil', 'ov.tool.pen'],
    ['marker', 'marker', 'ov.tool.marker'],
    ['line', 'line', 'ov.tool.line'],
    ['arrow', 'arrow', 'ov.tool.arrow'],
    ['rect', 'square', 'ov.tool.rect'],
    ['ellipse', 'circle', 'ov.tool.ellipse'],
    ['blur', 'grid', 'ov.tool.blur'],
    ['text', 'type', 'ov.tool.text'],
    ['picker', 'pipette', 'ov.tool.picker']
  ];
  const SWATCHES = ['#ff3b5c', '#ff9f1c', '#ffd60a', '#34d399', '#22d3ee', '#5b8cff', '#ffffff', '#111111'];
  const TOOL_CURSOR = { move: 'move', text: 'text', picker: 'crosshair' };

  // ---------------------------------------------------------------- durum
  const S = {
    scale: 1, sel: null, tool: 'move',
    color: '#ff3b5c', strokeSize: 4, fontSize: 22,
    items: [], redo: [], cur: null, drag: null, editing: null,
    ocr: null, merge: false, busy: false
  };
  let ui = {};

  const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
  // Sanal masaüstü boyutu (DIP). Pencere ilk açılışta daha küçük/büyük ölçülse bile
  // tuval ve seçim hesapları bu değere göre yapılır, görüntü gerilmez.
  const U = { w: 0, h: 0 };
  const W = () => U.w || window.innerWidth;
  const H = () => U.h || window.innerHeight;
  const inside = (p, r = S.sel) => !!r && p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
  const fontOf = (size) => `600 ${size}px "Segoe UI", system-ui, sans-serif`;

  function rectFrom(x1, y1, x2, y2) {
    const l = clamp(Math.min(x1, x2), 0, W()), r = clamp(Math.max(x1, x2), 0, W());
    const t = clamp(Math.min(y1, y2), 0, H()), b = clamp(Math.max(y1, y2), 0, H());
    return { x: l, y: t, w: r - l, h: b - t };
  }

  // ---------------------------------------------------------------- arayüz kurulumu
  // title bir çeviri anahtarıdır; metin, dil belli olunca I.apply ile doldurulur
  function btn(icon, title, cls = '') {
    const b = document.createElement('button');
    b.className = 'btn ' + cls;
    b.dataset.i18nTitle = title;
    b.title = t(title);
    b.innerHTML = svg(icon);
    return b;
  }
  const sep = () => Object.assign(document.createElement('div'), { className: 'sep' });

  function buildUI() {
    // Sol/sağ araç çubuğu
    ui.tool = {};
    TOOLS.forEach(([id, ic, title]) => {
      const b = btn(ic, title);
      b.onclick = () => setTool(id);
      ui.tool[id] = b;
      toolsEl.append(b);
    });
    ui.undo = btn('undo', 'ov.undo'); ui.undo.onclick = undo;
    ui.redo = btn('redo', 'ov.redo'); ui.redo.onclick = redo;
    const reselect = btn('reset', 'ov.reselect'); reselect.onclick = resetSelection;
    toolsEl.append(sep(), ui.undo, ui.redo, sep(), reselect);

    // Alt çubuk: renk + boyut + eylemler
    ui.sw = [];
    SWATCHES.forEach((c) => {
      const s = document.createElement('button');
      s.className = 'sw'; s.style.background = c; s.title = c;
      s.onclick = () => setColor(c);
      ui.sw.push(s);
      barEl.append(s);
    });
    const custom = document.createElement('label');
    custom.className = 'sw custom'; custom.dataset.i18nTitle = 'ov.customColor'; custom.title = t('ov.customColor');
    ui.colorInput = document.createElement('input');
    ui.colorInput.type = 'color';
    ui.colorInput.oninput = () => setColor(ui.colorInput.value);
    ui.colorInput.onchange = refocusEditor;
    custom.append(ui.colorInput);
    barEl.append(custom);

    const size = document.createElement('div');
    size.className = 'size';
    size.innerHTML = '<span id="size-label"></span><input type="range" id="size" min="1" max="24" step="1"><output id="size-val"></output>';
    barEl.append(size);
    ui.size = size.querySelector('#size'); ui.sizeVal = size.querySelector('#size-val'); ui.sizeLabel = size.querySelector('#size-label');
    ui.size.oninput = () => setSize(Number(ui.size.value));
    ui.size.onchange = ui.size.onmouseup = refocusEditor;

    const act = (icon, title, fn, cls, label) => {
      const b = btn(icon, title, cls);
      if (label) {
        const sp = document.createElement('span');
        sp.dataset.i18n = label;
        sp.textContent = t(label);
        b.append(sp);
      }
      b.onclick = fn;
      return b;
    };
    barEl.append(
      sep(),
      act('scan', 'ov.ocr', startOcr, '', 'ov.ocrLabel'),
      act('search', 'ov.lens', doGoogle),
      act('upload', 'ov.upload', doUpload),
      sep(),
      act('download', 'ov.save', doSave, 'save', 'ov.saveLabel'),
      act('copy', 'ov.copy', doCopy, 'primary', 'ov.copyLabel'),
      act('x', 'ov.close', () => window.noox.close(), 'close')
    );

    // OCR çubuğu
    ui.ocrStatus = document.createElement('div');
    ui.ocrStatus.className = 'status';
    const merge = document.createElement('label');
    merge.className = 'switch'; merge.dataset.i18nTitle = 'ov.mergeTitle';
    merge.innerHTML = '<input type="checkbox"><i></i><span data-i18n="ov.merge"></span>';
    ui.merge = merge.querySelector('input');
    ui.merge.checked = S.merge;
    ui.merge.onchange = () => { S.merge = ui.merge.checked; window.noox.setSettings({ mergeLines: S.merge }); };
    ui.copySel = act('copy', 'ov.copySel', copyOcrSelection, 'save', 'ov.copySelLabel');
    ui.copyAll = act('copy', 'ov.copyAll', copyOcrAll, 'primary', 'ov.copyAllLabel');
    ui.translate = act('translate', 'ov.translate', translateOcr, '', 'ov.translateLabel');
    ocrBar.append(ui.ocrStatus, sep(), merge, sep(), ui.translate, ui.copySel, ui.copyAll, act('x', 'ov.ocrExit', exitOcr, 'close'));
    I.apply(lang);

    // Panellerde tıklama odağı/seçimi bozmasın (aralık ve renk girdileri hariç)
    [toolsEl, barEl, ocrBar].forEach((p) =>
      p.addEventListener('mousedown', (e) => { if (!e.target.closest('input')) e.preventDefault(); })
    );
  }

  // ---------------------------------------------------------------- araç / renk / boyut
  function setTool(id) {
    if (S.ocr) return;
    commitEditor();
    S.tool = id;
    if (id !== 'picker') pickerEl.style.display = 'none';
    Object.entries(ui.tool).forEach(([k, b]) => b.classList.toggle('active', k === id));
    syncSizeUI();
    updateCursor();
  }

  function syncSizeUI() {
    const text = S.tool === 'text';
    ui.sizeLabel.textContent = t(text ? 'ov.fontSize' : 'ov.size');
    ui.size.min = text ? 12 : 1;
    ui.size.max = text ? 96 : 24;
    ui.size.value = text ? S.fontSize : S.strokeSize;
    ui.sizeVal.textContent = ui.size.value;
  }

  function setSize(v) {
    if (S.editing) {
      S.editing.size = v;
      editor.style.fontSize = v + 'px';
      editor.style.lineHeight = v * 1.25 + 'px';
      S.fontSize = v;
    } else if (S.tool === 'text') S.fontSize = v;
    else S.strokeSize = v;
    ui.sizeVal.textContent = v;
    persist();
  }

  function setColor(c) {
    S.color = c;
    ui.sw.forEach((s) => s.classList.toggle('active', s.title.toLowerCase() === c.toLowerCase()));
    if (S.editing) { S.editing.color = c; editor.style.color = c; }
    if (/^#[0-9a-f]{6}$/i.test(c)) ui.colorInput.value = c;
    persist();
  }

  let persistTimer;
  function persist() {
    clearTimeout(persistTimer);
    persistTimer = setTimeout(
      () => window.noox.setSettings({ color: S.color, strokeSize: S.strokeSize, fontSize: S.fontSize }),
      400
    );
  }

  function updateCursor(p) {
    if (S.ocr) { document.body.style.cursor = 'default'; return; }
    if (!S.sel) { document.body.style.cursor = 'crosshair'; return; }
    if (S.drag && S.drag.kind === 'move') { document.body.style.cursor = 'move'; return; }
    const over = p ? inside(p) : true;
    document.body.style.cursor = over ? TOOL_CURSOR[S.tool] || 'crosshair' : 'crosshair';
  }

  // ---------------------------------------------------------------- seçim
  function setSel(r) {
    r.w = Math.max(r.w, 1); r.h = Math.max(r.h, 1);
    S.sel = r;
    selEl.hidden = false;
    Object.assign(selEl.style, { left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px' });
    annEl.style.left = -r.x + 'px';
    annEl.style.top = -r.y + 'px';
    document.body.classList.add('has-sel');

    badge.hidden = false;
    badge.textContent = `${Math.round(r.w * S.scale)} × ${Math.round(r.h * S.scale)}`;
    const by = r.y - 30;
    badge.style.left = clamp(r.x, 4, W() - 90) + 'px';
    badge.style.top = (by < 4 ? r.y + 6 : by) + 'px';
    if (!S.drag || S.drag.kind !== 'new') placePanels();
  }

  function finishSelection() {
    document.body.classList.remove('dragging-new');
    if (!S.sel || S.sel.w < 6 || S.sel.h < 6) { clearSelection(); return; }
    showPanels();
  }

  function clearSelection() {
    S.sel = null;
    selEl.hidden = true; badge.hidden = true;
    toolsEl.hidden = true; barEl.hidden = true; ocrBar.hidden = true;
    document.body.classList.remove('has-sel', 'dragging-new');
  }

  function resetSelection() {
    commitEditor();
    if (S.ocr) exitOcr();
    S.items = []; S.redo = []; S.cur = null;
    render(); syncUndo();
    clearSelection();
    updateCursor();
  }

  function showPanels() {
    barEl.hidden = !!S.ocr;
    toolsEl.hidden = !!S.ocr;
    ocrBar.hidden = !S.ocr;
    placePanels();
  }

  const overlaps = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

  function placePanels() {
    if (!S.sel || (barEl.hidden && ocrBar.hidden)) return;
    const r = S.sel, g = 10, w = W(), h = H();
    const main = S.ocr ? ocrBar : barEl;
    const mw = main.offsetWidth, mh = main.offsetHeight;

    let mx = clamp(r.x + r.w - mw, 8, Math.max(8, w - mw - 8));
    let my = r.y + r.h + g;
    if (my + mh > h - 8) {
      my = r.y - mh - g;
      if (my < 8) my = clamp(r.y + r.h - mh - g, 8, Math.max(8, h - mh - 8));
    }
    main.style.left = mx + 'px';
    main.style.top = my + 'px';

    if (!S.ocr && !toolsEl.hidden) {
      const tw = toolsEl.offsetWidth, th = toolsEl.offsetHeight;
      let tx = r.x + r.w + g;
      if (tx + tw > w - 8) {
        tx = r.x - tw - g;
        if (tx < 8) tx = clamp(r.x + r.w - tw - g, 8, Math.max(8, w - tw - 8));
      }
      let ty = clamp(r.y, 8, Math.max(8, h - th - 8));
      const mr = { x: mx, y: my, w: mw, h: mh };
      if (overlaps({ x: tx, y: ty, w: tw, h: th }, mr)) {
        ty = clamp(my < r.y + r.h / 2 ? my + mh + g : my - th - g, 8, Math.max(8, h - th - 8));
      }
      toolsEl.style.left = tx + 'px';
      toolsEl.style.top = ty + 'px';
    }
  }

  // ---------------------------------------------------------------- çizim
  function render() {
    actx.setTransform(dpr, 0, 0, dpr, 0, 0);
    actx.clearRect(0, 0, W(), H());
    for (const it of S.items) drawItem(actx, it);
    if (S.cur) drawItem(actx, S.cur);
  }

  function strokePath(ctx, pts) {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    if (pts.length === 1) ctx.lineTo(pts[0][0] + 0.01, pts[0][1]);
    else if (pts.length === 2) ctx.lineTo(pts[1][0], pts[1][1]);
    else {
      for (let i = 1; i < pts.length - 1; i++) {
        const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2;
        ctx.quadraticCurveTo(pts[i][0], pts[i][1], mx, my);
      }
      const last = pts[pts.length - 1];
      ctx.lineTo(last[0], last[1]);
    }
    ctx.stroke();
  }

  // Hem ekranda hem dışa aktarırken aynı fonksiyon kullanılır
  // Ekranda arka plan tuvalinden, dışa aktarırken ham kırpmadan pikselleştirir (geri döndürülemez)
  const screenSrc = () => ({ canvas: bgEl, scale: S.scale, ox: 0, oy: 0 });
  const tiny = document.createElement('canvas');

  function drawBlur(ctx, it, src) {
    const x = Math.min(it.x1, it.x2), y = Math.min(it.y1, it.y2);
    const w = Math.abs(it.x2 - it.x1), h = Math.abs(it.y2 - it.y1);
    if (w < 1 || h < 1) return;
    const block = Math.max(6, it.size * 3); // büyük kalınlık = daha iri blok
    const tw = Math.max(1, Math.ceil(w / block)), th = Math.max(1, Math.ceil(h / block));
    tiny.width = tw; tiny.height = th;
    const t = tiny.getContext('2d');
    t.imageSmoothingEnabled = true; t.imageSmoothingQuality = 'high';
    t.drawImage(src.canvas, (x - src.ox) * src.scale, (y - src.oy) * src.scale, w * src.scale, h * src.scale, 0, 0, tw, th);
    // Seçim küçültülünce alan kırpmanın dışına taşar; yarı saydam kenar bloklarından ham görüntü sızmasın
    t.globalCompositeOperation = 'destination-over';
    t.fillStyle = '#000';
    t.fillRect(0, 0, tw, th);
    ctx.save();
    ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(tiny, 0, 0, tw, th, x, y, w, h);
    ctx.restore();
  }

  function drawItem(ctx, it, src) {
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = it.color; ctx.fillStyle = it.color; ctx.lineWidth = it.size;
    switch (it.type) {
      case 'pen':
        strokePath(ctx, it.pts);
        break;
      case 'marker':
        ctx.globalAlpha = 0.4; ctx.lineWidth = it.size * 3.5; ctx.lineCap = 'square';
        strokePath(ctx, it.pts);
        break;
      case 'line':
        ctx.beginPath(); ctx.moveTo(it.x1, it.y1); ctx.lineTo(it.x2, it.y2); ctx.stroke();
        break;
      case 'arrow': {
        const ang = Math.atan2(it.y2 - it.y1, it.x2 - it.x1);
        const head = Math.max(12, it.size * 4.2);
        ctx.beginPath(); ctx.moveTo(it.x1, it.y1);
        ctx.lineTo(it.x2 - Math.cos(ang) * head * 0.6, it.y2 - Math.sin(ang) * head * 0.6);
        ctx.stroke();
        ctx.beginPath(); ctx.moveTo(it.x2, it.y2);
        ctx.lineTo(it.x2 - head * Math.cos(ang - 0.45), it.y2 - head * Math.sin(ang - 0.45));
        ctx.lineTo(it.x2 - head * Math.cos(ang + 0.45), it.y2 - head * Math.sin(ang + 0.45));
        ctx.closePath(); ctx.fill();
        break;
      }
      case 'blur':
        drawBlur(ctx, it, src || screenSrc());
        break;
      case 'rect':
        ctx.lineJoin = 'miter';
        ctx.strokeRect(Math.min(it.x1, it.x2), Math.min(it.y1, it.y2), Math.abs(it.x2 - it.x1), Math.abs(it.y2 - it.y1));
        break;
      case 'ellipse':
        ctx.beginPath();
        ctx.ellipse((it.x1 + it.x2) / 2, (it.y1 + it.y2) / 2, Math.abs(it.x2 - it.x1) / 2, Math.abs(it.y2 - it.y1) / 2, 0, 0, Math.PI * 2);
        ctx.stroke();
        break;
      case 'text': {
        ctx.font = fontOf(it.size); ctx.textBaseline = 'middle';
        const lh = it.size * 1.25;
        it.text.split('\n').forEach((ln, i) => ctx.fillText(ln, it.x, it.y + (i + 0.5) * lh));
        break;
      }
    }
    ctx.restore();
  }

  function textBox(it) {
    actx.save(); actx.font = fontOf(it.size);
    const lines = it.text.split('\n');
    const w = Math.max(...lines.map((l) => actx.measureText(l).width));
    actx.restore();
    return { x: it.x, y: it.y, w, h: lines.length * it.size * 1.25 };
  }

  function hitText(p) {
    for (let i = S.items.length - 1; i >= 0; i--) {
      const it = S.items[i];
      if (it.type === 'text' && inside(p, textBox(it))) return it;
    }
    return null;
  }

  // ---------------------------------------------------------------- renk seçici
  const pickerEl = document.createElement('div');
  pickerEl.id = 'picker';
  pickerEl.innerHTML = '<div class="lens"><canvas width="11" height="11"></canvas></div><b></b><small></small>';
  document.body.append(pickerEl);
  const pickCtx = pickerEl.querySelector('canvas').getContext('2d');

  function updatePicker(p) {
    const x = Math.floor(p.x * S.scale), y = Math.floor(p.y * S.scale);
    const d = bgEl.getContext('2d').getImageData(x - 5, y - 5, 11, 11);
    pickCtx.putImageData(d, 0, 0);
    const o = (5 * 11 + 5) * 4;
    const [r, g, b] = [d.data[o], d.data[o + 1], d.data[o + 2]];
    const hex = '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase();
    S.picked = hex;
    pickerEl.querySelector('b').textContent = hex;
    pickerEl.querySelector('small').textContent = `rgb(${r}, ${g}, ${b})`;
    pickerEl.style.display = 'block';
    const w = pickerEl.offsetWidth, h = pickerEl.offsetHeight;
    pickerEl.style.left = (p.x + 24 + w > W() ? p.x - 24 - w : p.x + 24) + 'px';
    pickerEl.style.top = (p.y + 24 + h > H() ? p.y - 24 - h : p.y + 24) + 'px';
  }

  async function pickColor(p) {
    updatePicker(p);
    await window.noox.copyText(S.picked);
    toast(t('ov.picked', { hex: S.picked }));
  }

  function startDraw(p) {
    const t = S.tool;
    const base = { type: t, color: S.color, size: S.strokeSize };
    S.cur = t === 'pen' || t === 'marker'
      ? { ...base, pts: [[p.x, p.y]] }
      : { ...base, x1: p.x, y1: p.y, x2: p.x, y2: p.y };
    S.drag = { kind: 'draw' };
    render();
  }

  function updateDraw(p, shift) {
    const c = S.cur;
    if (!c) return;
    const q = { x: clamp(p.x, S.sel.x, S.sel.x + S.sel.w), y: clamp(p.y, S.sel.y, S.sel.y + S.sel.h) };
    if (c.pts) c.pts.push([q.x, q.y]);
    else {
      let x2 = q.x, y2 = q.y;
      if (shift) {
        const dx = x2 - c.x1, dy = y2 - c.y1;
        if (c.type === 'line' || c.type === 'arrow') {
          const len = Math.hypot(dx, dy), a = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4);
          x2 = c.x1 + Math.cos(a) * len; y2 = c.y1 + Math.sin(a) * len;
        } else {
          const side = Math.max(Math.abs(dx), Math.abs(dy));
          x2 = c.x1 + Math.sign(dx || 1) * side; y2 = c.y1 + Math.sign(dy || 1) * side;
        }
      }
      c.x2 = x2; c.y2 = y2;
    }
    render();
  }

  function endDraw() {
    const c = S.cur;
    S.cur = null;
    if (c && (c.pts || Math.hypot(c.x2 - c.x1, c.y2 - c.y1) > 2)) {
      S.items.push(c); S.redo.length = 0;
    }
    render(); syncUndo();
  }

  function undo() { if (S.editing) commitEditor(); if (S.items.length) { S.redo.push(S.items.pop()); render(); syncUndo(); } }
  function redo() { if (S.redo.length) { S.items.push(S.redo.pop()); render(); syncUndo(); } }
  function syncUndo() { ui.undo.disabled = !S.items.length; ui.redo.disabled = !S.redo.length; }

  // ---------------------------------------------------------------- metin kutuları
  function openEditor(it) {
    S.editing = it;
    Object.assign(editor.style, {
      display: 'block', left: it.x + 'px', top: it.y + 'px',
      fontSize: it.size + 'px', lineHeight: it.size * 1.25 + 'px', color: it.color
    });
    editor.contentEditable = 'plaintext-only';
    editor.textContent = it.text || '';
    focusEditorEnd();
  }

  function focusEditorEnd() {
    editor.focus();
    const range = document.createRange();
    range.selectNodeContents(editor); range.collapse(false);
    const sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(range);
  }

  // Yazarken kalınlık çubuğu ya da özel renk kullanıldıktan sonra yazmaya devam edilebilsin
  function refocusEditor() {
    if (S.editing) focusEditorEnd();
  }

  function commitEditor() {
    const it = S.editing;
    if (!it) return;
    S.editing = null;
    const text = editor.innerText.replace(/\n+$/, '');
    editor.style.display = 'none'; editor.textContent = '';
    if (text.trim()) {
      S.items.push({ type: 'text', x: it.x, y: it.y, text, color: it.color, size: it.size });
      S.redo.length = 0;
    }
    render(); syncUndo();
  }
  editor.addEventListener('blur', (e) => {
    // Odak paneldeki bir girdiye geçtiyse metin bitmemiştir: yazı boyutu ve renk canlı değişir
    if (e.relatedTarget && e.relatedTarget.closest('.panel')) return;
    commitEditor();
  });

  function startText(p) {
    const hit = hitText(p);
    if (hit) { S.drag = { kind: 'textmove', it: hit, ox: p.x - hit.x, oy: p.y - hit.y, sx: p.x, sy: p.y, moved: false }; return; }
    openEditor({ x: p.x, y: p.y - (S.fontSize * 1.25) / 2, text: '', color: S.color, size: S.fontSize });
  }

  // ---------------------------------------------------------------- fare
  window.addEventListener('mousedown', (e) => {
    if (e.button !== 0 || !S.ready) return;
    if (e.target.closest('#bar, #tools, #ocrbar, #toast')) return;
    const p = { x: e.clientX, y: e.clientY };

    if (S.ocr) { // OCR modunda seçimin içinde yerel metin seçimi çalışır
      if (!inside(p)) e.preventDefault();
      return;
    }
    if (e.target.closest('#editor')) return; // imleç yerleştirme
    e.preventDefault();
    if (S.editing) commitEditor();

    const h = e.target.closest('.handle');
    if (h && S.sel) { S.drag = { kind: 'resize', h: h.dataset.h, sx: p.x, sy: p.y, orig: { ...S.sel } }; return; }

    if (S.tool === 'picker' && S.sel) { pickColor(p); return; } // ekranın her yerinden renk alınabilir

    if (S.sel && inside(p)) {
      if (S.tool === 'move') S.drag = { kind: 'move', sx: p.x, sy: p.y, orig: { ...S.sel } };
      else if (S.tool === 'text') startText(p);
      else startDraw(p);
      updateCursor(p);
      return;
    }
    if (S.items.length) return; // çizim varken yanlışlıkla yeni seçim başlamasın
    S.drag = { kind: 'new', sx: p.x, sy: p.y };
    document.body.classList.add('dragging');
  });

  window.addEventListener('mousemove', (e) => {
    const p = { x: e.clientX, y: e.clientY };
    const d = S.drag;
    if (S.tool === 'picker' && !S.ocr && S.sel && !e.target.closest('.panel')) updatePicker(p);
    else if (pickerEl.style.display !== 'none') pickerEl.style.display = 'none';
    if (!d) { updateCursor(p); return; }
    switch (d.kind) {
      case 'new': {
        const r = rectFrom(d.sx, d.sy, p.x, p.y);
        if (!S.sel && r.w < 3 && r.h < 3) break;
        document.body.classList.add('dragging-new');
        setSel(r);
        break;
      }
      case 'move': {
        const o = d.orig;
        setSel({ x: clamp(o.x + p.x - d.sx, 0, W() - o.w), y: clamp(o.y + p.y - d.sy, 0, H() - o.h), w: o.w, h: o.h });
        break;
      }
      case 'resize': {
        const o = d.orig, dx = p.x - d.sx, dy = p.y - d.sy;
        let l = o.x, t = o.y, r = o.x + o.w, b = o.y + o.h;
        if (d.h.includes('w')) l += dx;
        if (d.h.includes('e')) r += dx;
        if (d.h.includes('n')) t += dy;
        if (d.h.includes('s')) b += dy;
        setSel(rectFrom(l, t, r, b));
        break;
      }
      case 'draw': updateDraw(p, e.shiftKey); break;
      case 'textmove':
        if (!d.moved && Math.hypot(p.x - d.sx, p.y - d.sy) > 3) d.moved = true;
        if (d.moved) { d.it.x = p.x - d.ox; d.it.y = p.y - d.oy; render(); }
        break;
    }
  });

  window.addEventListener('mouseup', () => {
    const d = S.drag;
    if (!d) return;
    S.drag = null;
    document.body.classList.remove('dragging');
    switch (d.kind) {
      case 'new': finishSelection(); break;
      case 'draw': endDraw(); break;
      case 'textmove':
        if (!d.moved) { // tıklama = düzenle
          const i = S.items.indexOf(d.it);
          if (i >= 0) S.items.splice(i, 1);
          render();
          openEditor({ ...d.it });
        }
        break;
    }
    placePanels();
    updateCursor();
  });

  window.addEventListener('dblclick', (e) => {
    if (S.sel || S.ocr || e.target.closest('.panel')) return;
    setSel({ x: 0, y: 0, w: W(), h: H() });
    finishSelection();
  });
  window.addEventListener('contextmenu', (e) => e.preventDefault());

  // ---------------------------------------------------------------- klavye
  window.addEventListener('keydown', (e) => {
    if (S.editing) {
      if (e.key === 'Escape' || (e.key === 'Enter' && (e.ctrlKey || e.metaKey))) { e.preventDefault(); commitEditor(); }
      return;
    }
    const k = e.key.toLowerCase();
    if (e.key === 'Escape') {
      if (S.tool === 'picker' && S.sel && !S.ocr) { setTool('move'); return; }
      S.ocr ? exitOcr() : window.noox.close();
      return;
    }

    if (e.ctrlKey || e.metaKey) {
      if (k === 'z' && !e.shiftKey) { e.preventDefault(); undo(); }
      else if (k === 'y' || (k === 'z' && e.shiftKey)) { e.preventDefault(); redo(); }
      else if (k === 'c' && S.sel && !S.ocr) { e.preventDefault(); doCopy(); }
      else if (k === 's' && S.sel && !S.ocr) { e.preventDefault(); doSave(); }
      else if (k === 'a' && S.ocr) { e.preventDefault(); selectAllOcr(); }
      return;
    }
    if (!S.sel || S.ocr) return;
    const map = { v: 'move', p: 'pen', m: 'marker', l: 'line', a: 'arrow', r: 'rect', e: 'ellipse', b: 'blur', t: 'text', i: 'picker' };
    if (map[k] && !e.altKey) { e.preventDefault(); setTool(map[k]); return; }
    const arrows = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] };
    if (arrows[k]) { // seçimi 1px (Shift ile 10px) kaydır
      e.preventDefault();
      const [dx, dy] = arrows[k], n = e.shiftKey ? 10 : 1, r = S.sel;
      setSel({ x: clamp(r.x + dx * n, 0, W() - r.w), y: clamp(r.y + dy * n, 0, H() - r.h), w: r.w, h: r.h });
    }
  });

  // ---------------------------------------------------------------- dışa aktarma
  function renderExport(withAnnotations = true) {
    const img = bgEl;
    const kx = img.width / W(), ky = img.height / H();
    const s = S.sel;
    const sx = Math.round(s.x * kx), sy = Math.round(s.y * ky);
    const sw = Math.max(1, Math.round(s.w * kx)), sh = Math.max(1, Math.round(s.h * ky));
    const c = document.createElement('canvas');
    c.width = sw; c.height = sh;
    const ctx = c.getContext('2d');
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
    if (withAnnotations && S.items.length) {
      let src = null;
      if (S.items.some((i) => i.type === 'blur')) { // bulanıklık yalnızca ham görüntüden hesaplanır
        const base = document.createElement('canvas');
        base.width = sw; base.height = sh;
        base.getContext('2d').drawImage(c, 0, 0);
        src = { canvas: base, scale: sw / s.w, ox: s.x, oy: s.y };
      }
      ctx.save();
      ctx.scale(sw / s.w, sh / s.h);
      ctx.translate(-s.x, -s.y);
      S.items.forEach((it) => drawItem(ctx, it, src));
      ctx.restore();
    }
    return c;
  }

  async function canvasPng(c) {
    const blob = await new Promise((r) => c.toBlob(r, 'image/png'));
    return new Uint8Array(await blob.arrayBuffer());
  }

  // ---------------------------------------------------------------- eylemler
  function toast(msg, kind) {
    toastEl.textContent = msg;
    toastEl.className = kind === 'err' ? 'err' : '';
    toastEl.hidden = false;
    clearTimeout(toast.t);
    toast.t = setTimeout(() => { toastEl.hidden = true; }, kind === 'err' ? 4200 : 2000);
  }

  async function withBusy(label, fn) {
    if (S.busy || !S.sel) return;
    S.busy = true;
    busyText.textContent = label; busyEl.hidden = false;
    try { return await fn(); }
    catch (e) { toast(t('ov.error', { msg: e && e.message ? e.message : e }), 'err'); }
    finally { S.busy = false; busyEl.hidden = true; }
  }

  async function doCopy() {
    commitEditor();
    await withBusy(t('ov.copying'), async () => {
      await window.noox.copyImage(await canvasPng(renderExport(true)));
      window.noox.close();
    });
  }

  async function doSave() {
    commitEditor();
    await withBusy(t('ov.saving'), async () => {
      const r = await window.noox.saveImage(await canvasPng(renderExport(true)));
      if (r && r.ok) window.noox.close();
    });
  }

  async function doUpload() {
    commitEditor();
    await withBusy(t('ov.uploading'), async () => {
      const r = await window.noox.uploadImage(await canvasPng(renderExport(true)));
      if (r && r.ok) window.noox.close();
      else toast(r && r.error ? r.error : t('ov.uploadFailed'), 'err');
    });
  }

  async function doGoogle() {
    commitEditor();
    await withBusy(t('ov.lensPreparing'), async () => {
      await window.noox.searchGoogle(await canvasPng(renderExport(true)));
      window.noox.close();
    });
  }

  // ---------------------------------------------------------------- OCR
  const processText = (t) => {
    t = String(t).replace(/\r/g, '');
    if (S.merge) t = t.replace(/\s*\n\s*/g, ' ').replace(/[ \t]{2,}/g, ' ');
    return t.trim();
  };
  const allOcrText = () => (S.ocr && S.ocr.lines ? S.ocr.lines.map((l) => l.text.trim()).join('\n') : '');

  async function startOcr() {
    if (S.ocr || !S.sel) return;
    commitEditor();
    const token = {};
    S.ocr = { token, lines: [] };
    document.body.classList.add('ocr-mode');
    clipEl.classList.add('scanning');
    setOcrStatus(t('ov.ocrReading'), true);
    showPanels();

    try {
      const c = renderExport(false); // OCR için üzerindeki çizimler olmadan, ham görüntü
      const up = c.width < 1400 && c.height < 1400 ? 2 : 1; // küçük yazıları büyüt
      let src = c;
      if (up > 1) {
        src = document.createElement('canvas');
        src.width = c.width * up; src.height = c.height * up;
        const x = src.getContext('2d');
        x.imageSmoothingQuality = 'high';
        x.drawImage(c, 0, 0, src.width, src.height);
      }
      const res = await window.noox.runOcr(await canvasPng(src));
      if (!S.ocr || S.ocr.token !== token) return; // arada çıkıldı
      clipEl.classList.remove('scanning');
      if (!res.ok) { toast(res.error, 'err'); exitOcr(); return; }
      if (!res.lines.length) { toast(t('ov.ocrNone')); exitOcr(); return; }
      S.ocr.lines = res.lines;
      renderOcrLayer(res.lines, src.width);
      setOcrStatus(t('ov.ocrFound', { n: res.lines.length }), false);
    } catch (e) {
      if (S.ocr && S.ocr.token === token) { toast(t('ov.ocrError', { msg: e.message || e }), 'err'); exitOcr(); }
    }
  }

  function renderOcrLayer(lines, imgW) {
    ocrLayer.textContent = '';
    const f = S.sel.w / imgW; // OCR pikselinden ekran pikseline
    lines.forEach((l, idx) => {
      const d = document.createElement('div');
      d.className = 'ocr-line';
      d.style.setProperty('--i', String(Math.min(idx, 40)));
      d.textContent = l.text.trim();
      const h = Math.max(6, (l.bbox.y1 - l.bbox.y0) * f), w = Math.max(4, (l.bbox.x1 - l.bbox.x0) * f);
      Object.assign(d.style, {
        left: l.bbox.x0 * f + 'px', top: l.bbox.y0 * f + 'px',
        height: h + 'px', lineHeight: h + 'px', fontSize: h * 0.82 + 'px', fontFamily: '"Segoe UI", system-ui, sans-serif'
      });
      ocrLayer.append(d);
      const natural = d.getBoundingClientRect().width || w;
      d.style.transform = `scaleX(${w / natural})`; // satırı görüntüdeki genişliğe oturt
    });
  }

  function setOcrStatus(text, spin) {
    ui.ocrStatus.innerHTML = (spin ? '<span class="spin"></span>' : '') + '<span></span>';
    ui.ocrStatus.lastChild.textContent = text;
    ui.copyAll.disabled = ui.copySel.disabled = ui.translate.disabled = !!spin;
    placePanels();
  }

  function exitOcr() {
    S.ocr = null;
    document.body.classList.remove('ocr-mode');
    clipEl.classList.remove('scanning');
    ocrLayer.textContent = '';
    window.getSelection().removeAllRanges();
    showPanels();
    updateCursor();
  }

  function selectAllOcr() {
    const r = document.createRange();
    r.selectNodeContents(ocrLayer);
    const s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
  }

  async function copyOcrSelection() {
    const t = processText(window.getSelection().toString());
    if (!t) { toast(tr('ov.selectFirst')); return; }
    await window.noox.copyText(t);
    toast(tr('ov.selCopied'));
  }

  async function translateOcr() {
    // Seçili metin varsa onu, yoksa tüm metni çevirir. Tarayıcı açılacağı için seçim ekranı kapanır.
    const t = processText(window.getSelection().toString() || allOcrText());
    if (!t) return;
    await window.noox.translateText(t);
    window.noox.close();
  }

  async function copyOcrAll() {
    const t = processText(allOcrText());
    if (!t) return;
    await window.noox.copyText(t);
    toast(tr('ov.allCopied'));
  }

  document.addEventListener('copy', (e) => { // Ctrl+C, OCR modunda metni kopyalar
    if (!S.ocr) return;
    const t = processText(window.getSelection().toString() || allOcrText());
    if (!t) return;
    e.preventDefault();
    e.clipboardData.setData('text/plain', t);
    toast(tr('ov.textCopied'));
  });

  // ---------------------------------------------------------------- başlangıç
  // Ham BGRA pikselleri RGBA'ya çevirir (R ve B yer değiştirir, alfa opak yapılır)
  function bgraToImageData(buf, w, h) {
    let u32;
    if (buf.byteOffset % 4 === 0) u32 = new Uint32Array(buf.buffer, buf.byteOffset, w * h);
    else u32 = new Uint32Array(buf.buffer.slice(buf.byteOffset, buf.byteOffset + w * h * 4));
    for (let i = 0; i < u32.length; i++) {
      const v = u32[i];
      u32[i] = (v & 0x0000ff00) | ((v & 0xff) << 16) | ((v >>> 16) & 0xff) | 0xff000000;
    }
    return new ImageData(new Uint8ClampedArray(u32.buffer, u32.byteOffset, w * h * 4), w, h);
  }

  async function boot(data) {
    const t0 = performance.now();
    const ipcMs = Date.now() - data.sentAt; // ana süreçten sayfaya veri aktarımı
    let swizzleMs = 0, putMs = 0, drawMs = 0;

    // Monitör görüntülerini tek bir sanal masaüstü tuvalinde birleştir
    U.w = data.bounds.width; U.h = data.bounds.height;
    S.scale = data.scale || 1;
    dpr = S.scale; // açıklama tuvali, yakalanan ekranın çözünürlüğünde çizilir
    bgEl.width = Math.round(U.w * S.scale);
    bgEl.height = Math.round(U.h * S.scale);
    bgEl.style.width = U.w + 'px';   // 100vw değil: pencere boyutundan bağımsız
    bgEl.style.height = U.h + 'px';
    const bctx = bgEl.getContext('2d');
    bctx.imageSmoothingQuality = 'high';
    const tmp = document.createElement('canvas');
    const shotInfo = [];
    for (const s of data.shots) {
      tmp.width = s.width; tmp.height = s.height;
      let t = performance.now();
      const img = s.format === 'rgba'
        ? new ImageData(new Uint8ClampedArray(s.bitmap.buffer, s.bitmap.byteOffset, s.width * s.height * 4), s.width, s.height)
        : bgraToImageData(s.bitmap, s.width, s.height);
      swizzleMs += performance.now() - t; t = performance.now();
      tmp.getContext('2d').putImageData(img, 0, 0);
      putMs += performance.now() - t; t = performance.now();
      bctx.drawImage(tmp, s.rect.x * S.scale, s.rect.y * S.scale, s.rect.w * S.scale, s.rect.h * S.scale);
      drawMs += performance.now() - t;
      shotInfo.push({ rect: s.rect, px: [s.width, s.height] });
    }
    tmp.width = tmp.height = 1;
    window.noox.log('açıldı ' + JSON.stringify({ inner: [innerWidth, innerHeight], union: [U.w, U.h], dpr, scale: S.scale, shots: shotInfo, ms: { ipc: ipcMs, bgraCevirme: Math.round(swizzleMs), putImageData: Math.round(putMs), drawImage: Math.round(drawMs), toplamBoot: Math.round(performance.now() - t0) } }));

    lang = data.lang || lang;
    I.apply(lang);
    syncSizeUI();

    const cfg = data.settings || {};
    S.strokeSize = cfg.strokeSize || 4; S.fontSize = cfg.fontSize || 22; S.merge = !!cfg.mergeLines;
    ui.merge.checked = S.merge;

    annEl.width = Math.round(W() * dpr); annEl.height = Math.round(H() * dpr);
    annEl.style.width = W() + 'px'; annEl.style.height = H() + 'px';
    window.addEventListener('resize', () => window.noox.log('pencere yeniden boyutlandı ' + innerWidth + 'x' + innerHeight + ' (birleşik masaüstü ' + U.w + 'x' + U.h + ')'));

    setColor(cfg.color || '#ff3b5c');
    setTool('move');
    syncUndo();
    S.ready = true;
    window.noox.ready();
  }

  // Arayüz hemen kurulur; ekran verisi gelince boot çalışır
  buildUI();
  window.noox.onInit((data) => boot(data).catch((e) => { console.error(e); window.noox.close(); }));
})();
