const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('minidc', {
  discord: {
    connect: (clientId) => ipcRenderer.invoke('discord:connect', clientId),
    disconnect: () => ipcRenderer.invoke('discord:disconnect'),
    startPresence: (config) => ipcRenderer.invoke('discord:start-presence', config),
    stopPresence: () => ipcRenderer.invoke('discord:stop-presence'),
    getStatus: () => ipcRenderer.invoke('discord:get-status'),
    onStatusChange: (callback) => {
      if (typeof callback !== 'function') return () => {};
      const listener = (_event, payload) => callback(payload);
      ipcRenderer.on('discord:status-changed', listener);
      return () => ipcRenderer.removeListener('discord:status-changed', listener);
    },
  },
  store: {
    getState: () => ipcRenderer.invoke('store:get-state'),
    saveLastConfig: (config) => ipcRenderer.invoke('store:save-last-config', config),
    savePreset: (preset) => ipcRenderer.invoke('store:save-preset', preset),
    renamePreset: (id, name) => ipcRenderer.invoke('store:rename-preset', { id, name }),
    deletePreset: (id) => ipcRenderer.invoke('store:delete-preset', id),
    markPresetUsed: (id) => ipcRenderer.invoke('store:mark-preset-used', id),
    saveSettings: (settings) => ipcRenderer.invoke('store:save-settings', settings),
    clearAll: () => ipcRenderer.invoke('store:clear-all'),
  },
  app: {
    getVersion: () => ipcRenderer.invoke('app:get-version'),
    openExternal: (url) => ipcRenderer.invoke('app:open-external', url),
    minimizeWindow: () => ipcRenderer.invoke('window:minimize'),
    maximizeWindow: () => ipcRenderer.invoke('window:maximize'),
    closeWindow: () => ipcRenderer.invoke('window:close'),
    onTrayAction: (callback) => {
      if (typeof callback !== 'function') return () => {};
      const listener = (_event, action) => callback(action);
      ipcRenderer.on('app:tray-action', listener);
      return () => ipcRenderer.removeListener('app:tray-action', listener);
    },
  },
});
