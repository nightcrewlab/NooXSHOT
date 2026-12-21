'use strict';
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('noox', {
  getAll: () => ipcRenderer.invoke('settings:get-all'),
  set: (patch) => ipcRenderer.invoke('settings:set', patch),
  setHotkey: (accel) => ipcRenderer.invoke('settings:set-hotkey', accel),
  resetHotkey: () => ipcRenderer.invoke('settings:reset-hotkey'),
  hotkeyRecording: (on) => ipcRenderer.invoke('settings:hotkey-recording', on),
  setAutoStart: (on) => ipcRenderer.invoke('settings:set-autostart', on),
  adminStatus: () => ipcRenderer.invoke('admin:status'),
  adminSet: (on) => ipcRenderer.invoke('admin:set', on),
  adminRestart: () => ipcRenderer.invoke('admin:restart'),
  revealLog: () => ipcRenderer.invoke('log:reveal'),
  captureNow: () => ipcRenderer.invoke('capture:start'),
  checkUpdate: () => ipcRenderer.invoke('update:check'),
  installUpdate: () => ipcRenderer.invoke('update:install'),
  onUpdateState: (cb) => ipcRenderer.on('update:state', (_e, st) => cb(st))
});
