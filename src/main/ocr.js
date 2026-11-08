'use strict';
const { app } = require('electron');
const fs = require('fs');
const path = require('path');
const paths = require('./paths');
const settings = require('./settings');

let worker = null;
let workerKey = null;
let idleTimer = null;
let chain = Promise.resolve();

const IDLE_MS = 90 * 1000; // boşta kalınca belleği geri ver

async function killWorker() {
  clearTimeout(idleTimer);
  if (worker) {
    const w = worker;
    worker = null;
    workerKey = null;
    try { await w.terminate(); } catch { /* yoksay */ }
  }
}

// Gömülü dil dosyaları varsa onları kullanır (çevrimdışı), yoksa ilk kullanımda indirir.
function langOptions(lang) {
  const langs = lang.split('+');
  const bundled = langs.every((l) => fs.existsSync(path.join(paths.tessdata, `${l}.traineddata.gz`)));
  const cachePath = path.join(app.getPath('userData'), 'tessdata');
  fs.mkdirSync(cachePath, { recursive: true });
  return bundled
    ? { langPath: paths.tessdata, gzip: true, cachePath, logger: () => {} }
    : { cachePath, logger: () => {} };
}

async function ensureWorker(lang) {
  if (worker && workerKey === lang) return worker;
  await killWorker();
  const { createWorker } = require('tesseract.js');
  worker = await createWorker(lang, 1, langOptions(lang));
  workerKey = lang;
  return worker;
}

async function run(buf) {
  const lang = settings.get().ocrLang || 'tur+eng';
  clearTimeout(idleTimer);
  try {
    const w = await ensureWorker(lang);
    const { data } = await w.recognize(buf, {}, { blocks: true });
    const lines = [];
    for (const b of data.blocks || []) {
      for (const p of b.paragraphs || []) {
        for (const l of p.lines || []) {
          const text = (l.text || '').replace(/\s+$/g, '');
          if (text.trim()) lines.push({ text, bbox: l.bbox });
        }
      }
    }
    return { text: (data.text || '').trim(), lines };
  } catch (e) {
    await killWorker();
    throw e;
  } finally {
    idleTimer = setTimeout(killWorker, IDLE_MS);
  }
}

function recognize(buf) {
  const job = chain.then(() => run(buf));
  chain = job.catch(() => {});
  return job;
}

module.exports = { recognize, shutdown: killWorker };
