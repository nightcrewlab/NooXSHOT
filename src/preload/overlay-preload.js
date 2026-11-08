'use strict';
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('noox', {
  log: (msg) => ipcRenderer.send('log:write', String(msg)),
  // Pencere önceden yüklenir; yakalama hazır olunca ana süreç başlangıç verisini gönderir
  onInit: (cb) => ipcRenderer.once('overlay:init', (_e, data) => cb(data)),
  ready: () => ipcRenderer.send('overlay:ready'),
  close: () => ipcRenderer.send('overlay:close'),
  copyImage: (png) => ipcRenderer.invoke('image:copy', png),
  saveImage: (png) => ipcRenderer.invoke('image:save', png),
  uploadImage: (png) => ipcRenderer.invoke('image:upload', png),
  searchGoogle: (png) => ipcRenderer.invoke('image:google', png),
  runOcr: (png) => ipcRenderer.invoke('ocr:run', png),
  translateText: (text) => ipcRenderer.invoke('text:translate', text),
  copyText: (text) => ipcRenderer.invoke('text:copy', text),
  setSettings: (patch) => ipcRenderer.invoke('settings:set', patch)
});
