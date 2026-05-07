const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('electronAPI', {
  showNotification: (title, body) => ipcRenderer.invoke('show-notification', { title, body }),
  minimizeToTray: () => ipcRenderer.invoke('minimize-to-tray'),
  getWorkTime: () => ipcRenderer.invoke('get-work-time'),
  getShortBreak: () => ipcRenderer.invoke('get-short-break'),
  getLongBreak: () => ipcRenderer.invoke('get-long-break'),
  getPomodorosBeforeLongBreak: () => ipcRenderer.invoke('get-pomodoros-before-long-break')
})