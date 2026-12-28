const {contextBridge, ipcRenderer} = require('electron');

contextBridge.exposeInMainWorld('cinewaveDesktop', {
  isDesktop: true,
  setStreamHeaders: (url, headers) =>
    ipcRenderer.invoke('cinewave:set-stream-headers', {url, headers}),
  clearStreamHeaders: () =>
    ipcRenderer.invoke('cinewave:clear-stream-headers'),
  toggleFullscreen: () =>
    ipcRenderer.invoke('cinewave:toggle-fullscreen'),
  isFullscreen: () =>
    ipcRenderer.invoke('cinewave:is-fullscreen'),
  openExternal: url =>
    ipcRenderer.invoke('cinewave:open-external', url),
});
