const path = require('path');
const fs = require('fs');
const {
  app,
  BrowserWindow,
  ipcMain,
  Tray,
  Menu,
  nativeImage,
  shell,
} = require('electron');

const { AppStore, sanitizeConfig, sanitizeSettings } = require('./store');
const { DiscordRpcManager, isValidClientId } = require('./discord-rpc');

const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged;
const VITE_DEV_URL = 'http://localhost:5173';

let mainWindow = null;
let tray = null;
let store = null;
let rpcManager = null;
let isQuitting = false;

const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    showMainWindow();
  });
}

function getAssetPath(filename) {
  const candidates = [
    path.join(__dirname, '..', 'assets', filename),
    path.join(process.resourcesPath || '', 'assets', filename),
  ];
  for (const p of candidates) {
    if (p && fs.existsSync(p)) return p;
  }
  return candidates[0];
}

function getAppIcon() {
  const pngPath = getAssetPath('icon.png');
  if (fs.existsSync(pngPath)) {
    return nativeImage.createFromPath(pngPath);
  }
  const icoPath = getAssetPath('icon.ico');
  if (fs.existsSync(icoPath)) {
    return nativeImage.createFromPath(icoPath);
  }
  return nativeImage.createEmpty();
}

function showMainWindow() {
  if (!mainWindow) return;
  if (mainWindow.isMinimized()) mainWindow.restore();
  mainWindow.show();
  mainWindow.focus();
}

function broadcastStatus(statusPayload) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('discord:status-changed', statusPayload);
  }
  updateTrayMenu();
}

function updateTrayMenu() {
  if (!tray) return;
  const status = rpcManager ? rpcManager.getStatus() : { status: 'disconnected', presenceActive: false };
  const statusLabel =
    status.status === 'connected'
      ? status.presenceActive
        ? `Active: ${status.appName || 'Rich Presence'}`
        : `Connected: ${status.appName || status.clientId}`
      : 'Disconnected';

  const contextMenu = Menu.buildFromTemplate([
    { label: `minidc — ${statusLabel}`, enabled: false },
    { type: 'separator' },
    {
      label: 'Open minidc',
      click: () => showMainWindow(),
    },
    {
      label: 'Stop Rich Presence',
      enabled: Boolean(status.presenceActive),
      click: async () => {
        if (rpcManager) {
          await rpcManager.stopPresence().catch(() => {});
        }
      },
    },
    { type: 'separator' },
    {
      label: 'Quit minidc',
      click: () => {
        isQuitting = true;
        app.quit();
      },
    },
  ]);

  tray.setContextMenu(contextMenu);
}

function createTray() {
  if (tray) return;
  const icon = getAppIcon();
  tray = new Tray(icon.isEmpty() ? nativeImage.createEmpty() : icon.resize({ width: 16, height: 16 }));
  tray.setToolTip('minidc — Discord Rich Presence');
  tray.on('click', () => {
    if (!mainWindow) return;
    if (mainWindow.isVisible()) {
      mainWindow.focus();
    } else {
      showMainWindow();
    }
  });
  updateTrayMenu();
}

function applyStartupSetting(launchOnStartup) {
  try {
    if (app.isPackaged) {
      app.setLoginItemSettings({
        openAtLogin: Boolean(launchOnStartup),
        path: process.execPath,
      });
    }
  } catch (err) {
    console.warn('[Startup] Could not update login item settings:', err.message);
  }
}

function createMainWindow() {
  const settings = store.getState().settings;
  const icon = getAppIcon();

  mainWindow = new BrowserWindow({
    width: 1200,
    height: 780,
    minWidth: 960,
    minHeight: 640,
    show: false,
    frame: false,
    backgroundColor: '#0D0D0F',
    icon: icon.isEmpty() ? undefined : icon,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      devTools: isDev,
    },
  });

  if (isDev && process.env.NODE_ENV === 'development') {
    mainWindow.loadURL(VITE_DEV_URL);
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }

  mainWindow.once('ready-to-show', () => {
    if (!settings.startMinimized) {
      mainWindow.show();
    } else if (!settings.minimizeToTray) {
      mainWindow.show();
      mainWindow.minimize();
    }
  });

  mainWindow.on('close', (event) => {
    const currentSettings = store.getState().settings;
    if (!isQuitting && currentSettings.minimizeToTray) {
      event.preventDefault();
      mainWindow.hide();
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function registerIpcHandlers() {
  ipcMain.handle('discord:connect', async (_event, clientId) => {
    if (typeof clientId !== 'string' || !isValidClientId(clientId.trim())) {
      return { ok: false, error: 'Please enter a valid 17–20 digit Discord Application Client ID.' };
    }
    try {
      const status = await rpcManager.connect(clientId.trim());
      return { ok: true, status };
    } catch (err) {
      return { ok: false, error: err.message, status: rpcManager.getStatus() };
    }
  });

  ipcMain.handle('discord:disconnect', async () => {
    try {
      const status = await rpcManager.disconnect(false);
      return { ok: true, status };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  });

  ipcMain.handle('discord:start-presence', async (_event, rawConfig) => {
    if (!rawConfig || typeof rawConfig !== 'object') {
      return { ok: false, error: 'Invalid Rich Presence configuration.' };
    }
    try {
      const clean = sanitizeConfig(rawConfig);
      store.saveLastConfig(clean);
      const status = await rpcManager.startPresence(clean);
      return { ok: true, status };
    } catch (err) {
      return { ok: false, error: err.message, status: rpcManager.getStatus() };
    }
  });

  ipcMain.handle('discord:stop-presence', async () => {
    try {
      const status = await rpcManager.stopPresence();
      return { ok: true, status };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  });

  ipcMain.handle('discord:get-status', () => {
    return rpcManager.getStatus();
  });

  ipcMain.handle('store:get-state', () => {
    return store.getState();
  });

  ipcMain.handle('store:save-last-config', (_event, rawConfig) => {
    if (!rawConfig || typeof rawConfig !== 'object') {
      return { ok: false, error: 'Invalid configuration object.' };
    }
    const saved = store.saveLastConfig(rawConfig);
    return { ok: true, lastConfig: saved };
  });

  ipcMain.handle('store:save-preset', (_event, payload) => {
    if (!payload || typeof payload !== 'object') {
      return { ok: false, error: 'Invalid preset payload.' };
    }
    try {
      const preset = store.savePreset(payload);
      return { ok: true, preset, state: store.getState() };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  });

  ipcMain.handle('store:rename-preset', (_event, payload) => {
    if (!payload || typeof payload.id !== 'string' || typeof payload.name !== 'string') {
      return { ok: false, error: 'Invalid rename parameters.' };
    }
    try {
      const preset = store.renamePreset(payload.id, payload.name);
      return { ok: true, preset, state: store.getState() };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  });

  ipcMain.handle('store:delete-preset', (_event, id) => {
    if (typeof id !== 'string') {
      return { ok: false, error: 'Invalid preset ID.' };
    }
    try {
      store.deletePreset(id);
      return { ok: true, state: store.getState() };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  });

  ipcMain.handle('store:mark-preset-used', (_event, id) => {
    if (typeof id !== 'string') return { ok: false };
    const recentPresetIds = store.markPresetUsed(id);
    return { ok: true, recentPresetIds };
  });

  ipcMain.handle('store:save-settings', (_event, rawSettings) => {
    if (!rawSettings || typeof rawSettings !== 'object') {
      return { ok: false, error: 'Invalid settings object.' };
    }
    const settings = store.saveSettings(sanitizeSettings(rawSettings));
    applyStartupSetting(settings.launchOnStartup);
    return { ok: true, settings };
  });

  ipcMain.handle('store:clear-all', async () => {
    await rpcManager.stopPresence().catch(() => {});
    const state = store.clearAll();
    applyStartupSetting(false);
    return { ok: true, state };
  });

  ipcMain.handle('app:get-version', () => {
    return app.getVersion();
  });

  ipcMain.handle('app:open-external', async (_event, url) => {
    if (typeof url !== 'string' || (!url.startsWith('https://') && !url.startsWith('http://'))) {
      return { ok: false, error: 'Invalid URL.' };
    }
    await shell.openExternal(url);
    return { ok: true };
  });

  ipcMain.handle('window:minimize', () => {
    if (mainWindow) mainWindow.minimize();
  });

  ipcMain.handle('window:maximize', () => {
    if (!mainWindow) return;
    if (mainWindow.isMaximized()) {
      mainWindow.unmaximize();
    } else {
      mainWindow.maximize();
    }
  });

  ipcMain.handle('window:close', () => {
    if (mainWindow) mainWindow.close();
  });
}

app.whenReady().then(() => {
  app.setAppUserModelId('com.minidc.app');
  store = new AppStore();
  rpcManager = new DiscordRpcManager(broadcastStatus);

  registerIpcHandlers();
  createTray();
  createMainWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    } else {
      showMainWindow();
    }
  });
});

app.on('before-quit', async () => {
  isQuitting = true;
  if (rpcManager) {
    await rpcManager.destroy().catch(() => {});
  }
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin' && !store?.getState()?.settings?.minimizeToTray) {
    app.quit();
  }
});
