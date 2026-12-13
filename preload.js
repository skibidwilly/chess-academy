// The page gets a few safe functions: the coach voice, data backups and file open/save dialogs.
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('coachVoice', { say: text => ipcRenderer.invoke('tts:say', text) });
contextBridge.exposeInMainWorld('caFiles', {
  backup: (json, reason) => ipcRenderer.invoke('data:backup', json, reason),
  list: () => ipcRenderer.invoke('data:list'),
  read: name => ipcRenderer.invoke('data:read', name),
  save: (name, text, kind) => ipcRenderer.invoke('file:save', name, text, kind),
  open: kind => ipcRenderer.invoke('file:open', kind),
  info: () => ipcRenderer.invoke('app:info'),
  chesscom: path => ipcRenderer.invoke('chesscom:get', path)
});
