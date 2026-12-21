'use strict';
// Ana süreç için çeviri yardımcısı: ayardaki dil ("auto", "tr", "en") sistem diline göre çözülür.
const { app } = require('electron');
const core = require('../i18n');
const settings = require('./settings');

function systemLocale() {
  try { return app.getLocale() || ''; } catch { return ''; }
}

function lang() {
  return core.resolve(settings.get().language, systemLocale());
}

const t = (key, vars) => core.t(lang(), key, vars);

module.exports = { t, lang, LANGS: core.LANGS };
