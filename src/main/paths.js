'use strict';
const path = require('path');

const root = path.join(__dirname, '..', '..');

module.exports = {
  root,
  assets: path.join(root, 'assets'),
  tessdata: path.join(root, 'assets', 'tessdata'),
  preload: (name) => path.join(__dirname, '..', 'preload', name),
  renderer: (...p) => path.join(__dirname, '..', 'renderer', ...p)
};
