'use strict';
// assets/icon.svg ve assets/tray.svg dosyalarından PNG ve ICO üretir.
// Kullanım: npm run icons   (devDependency: @resvg/resvg-js)
const fs = require('fs');
const path = require('path');
const { Resvg } = require('@resvg/resvg-js');

const assets = path.join(__dirname, '..', 'assets');
const render = (svgFile, size) =>
  new Resvg(fs.readFileSync(path.join(assets, svgFile)), { fitTo: { mode: 'width', value: size } })
    .render()
    .asPng();

// Uygulama ikonu
fs.writeFileSync(path.join(assets, 'icon.png'), render('icon.svg', 512));

// Tepsi ikonu (Electron @2x vb. dosyaları otomatik seçer)
fs.writeFileSync(path.join(assets, 'tray.png'), render('tray.svg', 16));
fs.writeFileSync(path.join(assets, 'tray@1.5x.png'), render('tray.svg', 24));
fs.writeFileSync(path.join(assets, 'tray@2x.png'), render('tray.svg', 32));
fs.writeFileSync(path.join(assets, 'tray@3x.png'), render('tray.svg', 48));

// Windows .ico (PNG gömülü, çoklu boyut)
const sizes = [16, 24, 32, 48, 64, 128, 256];
const pngs = sizes.map((s) => render('icon.svg', s));
const head = Buffer.alloc(6);
head.writeUInt16LE(0, 0);
head.writeUInt16LE(1, 2);
head.writeUInt16LE(sizes.length, 4);
const dir = Buffer.alloc(16 * sizes.length);
let offset = 6 + dir.length;
sizes.forEach((s, i) => {
  const o = i * 16;
  dir.writeUInt8(s >= 256 ? 0 : s, o);
  dir.writeUInt8(s >= 256 ? 0 : s, o + 1);
  dir.writeUInt8(0, o + 2);
  dir.writeUInt8(0, o + 3);
  dir.writeUInt16LE(1, o + 4);
  dir.writeUInt16LE(32, o + 6);
  dir.writeUInt32LE(pngs[i].length, o + 8);
  dir.writeUInt32LE(offset, o + 12);
  offset += pngs[i].length;
});
fs.writeFileSync(path.join(assets, 'icon.ico'), Buffer.concat([head, dir, ...pngs]));
console.log('İkonlar üretildi.');
