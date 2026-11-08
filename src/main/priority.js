'use strict';
// Oyun açıkken CPU için yarışmamak adına NooXSHOT süreçlerinin önceliğini biraz yükseltir.
const os = require('os');
const { app } = require('electron');
const { log } = require('./log');

function boost() {
  try {
    const level = os.constants.priority.PRIORITY_ABOVE_NORMAL;
    let n = 0;
    for (const m of app.getAppMetrics()) {
      try { os.setPriority(m.pid, level); n++; } catch { /* yetki yoksa yoksay */ }
    }
    log('süreç önceliği yükseltildi', { süreç: n });
  } catch (e) {
    log('öncelik ayarlanamadı', String(e && e.message ? e.message : e));
  }
}

module.exports = { boost };
