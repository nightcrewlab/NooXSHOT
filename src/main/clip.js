'use strict';
// Pano yardımcıları. Electron 45+ Promise tabanlı clipboard API'sini kullanır,
// eski sürümlerdeki writeImage/writeText çağrılarına da geri dönebilir.
const electron = require('electron');
const { clipboard, nativeImage } = electron;

async function writeText(text) {
  await clipboard.writeText(String(text));
}

async function writeImagePng(buf) {
  if (typeof clipboard.writeImage === 'function') {
    clipboard.writeImage(nativeImage.createFromBuffer(buf));
    return;
  }
  const blob = new Blob([buf], { type: 'image/png' });
  await clipboard.write([new electron.ClipboardItem({ 'image/png': blob })]);
}

module.exports = { writeText, writeImagePng };
