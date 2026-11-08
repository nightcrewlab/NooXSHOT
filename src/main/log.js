'use strict';
// Basit tanılama günlüğü: kısayol tetiklendi mi, yakalama hangi adımda takıldı gibi sorular için.
const { app } = require('electron');
const fs = require('fs');
const path = require('path');

const file = () => path.join(app.getPath('userData'), 'nooxshot.log');

function log(...args) {
  try {
    const text = args.map((a) => (typeof a === 'string' ? a : JSON.stringify(a))).join(' ');
    const f = file();
    try { if (fs.statSync(f).size > 512 * 1024) fs.writeFileSync(f, ''); } catch { /* dosya yok */ }
    fs.appendFileSync(f, `${new Date().toISOString()}  ${text}\n`);
  } catch { /* günlük hatası uygulamayı etkilemesin */ }
}

module.exports = { log, file };
