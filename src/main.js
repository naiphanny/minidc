import './styles/main.css';
import { refreshIcons } from './utils/icons.js';
import { showToast } from './components/toast.js';
import { openConfirmModal, openInputModal } from './components/modal.js';
import { updatePreviewTimerDom } from './components/preview.js';
import { renderDashboard } from './pages/dashboard.js';
import { renderPresence } from './pages/presence.js';
import { renderPresets } from './pages/presets.js';
import { renderSettings } from './pages/settings.js';
import { renderAbout } from './pages/about.js';

const PAGES = {
  dashboard: renderDashboard,
  presence: renderPresence,
  presets: renderPresets,
  settings: renderSettings,
  about: renderAbout,
};

let currentPage = 'dashboard';
let appState = {
  lastConfig: {
    clientId: '',
    activityType: 0,
    details: '',
    state: '',
    largeImageKey: '',
    largeImageText: '',
    smallImageKey: '',
    smallImageText: '',
    partySize: '',
    partyMax: '',
    partyId: '',
    startTimestamp: '',
    endTimestamp: '',
    joinSecret: '',
    matchSecret: '',
  },
  presets: [],
  recentPresetIds: [],
  settings: {
    launchOnStartup: false,
    minimizeToTray: true,
    startMinimized: false,
    theme: 'dark',
  },
};

let rpcStatus = {
  status: 'disconnected',
  message: 'Not connected to Discord',
  clientId: '',
  appName: '',
  user: null,
  presenceActive: false,
  presenceStartedAt: null,
};

let appVersion = '1.0.0';
let saveDebounceTimer = null;

function applyTheme(theme) {
  const root = document.documentElement;
  let effective = theme;
  if (theme === 'system') {
    effective = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  if (effective === 'light') {
    root.classList.remove('dark');
    root.classList.add('light');
  } else {
    root.classList.remove('light');
    root.classList.add('dark');
  }
}

function updateGlobalStatusIndicators() {
  const titleDot = document.getElementById('titlebar-status-dot');
  const titleText = document.getElementById('titlebar-status-text');
  const sideBadge = document.getElementById('sidebar-rpc-badge');
  const sideText = document.getElementById('sidebar-rpc-text');
  const sidePresence = document.getElementById('sidebar-presence-text');

  let dotClass = 'bg-status-error';
  let label = 'Disconnected';

  if (rpcStatus.status === 'connected') {
    dotClass = 'bg-status-success';
    label = rpcStatus.presenceActive ? 'Active' : 'Connected';
  } else if (rpcStatus.status === 'connecting') {
    dotClass = 'bg-status-warning animate-pulse';
    label = 'Connecting';
  } else if (rpcStatus.status === 'error') {
    dotClass = 'bg-status-error';
    label = 'Error';
  }

  if (titleDot) titleDot.className = `w-1.5 h-1.5 rounded-full ${dotClass}`;
  if (titleText) titleText.textContent = label;
  if (sideBadge) sideBadge.className = `w-2 h-2 rounded-full ${dotClass}`;
  if (sideText) {
    sideText.textContent =
      rpcStatus.status === 'connected'
        ? rpcStatus.appName || rpcStatus.clientId
        : rpcStatus.status === 'connecting'
          ? 'Connecting...'
          : 'Not connected';
  }
  if (sidePresence) {
    sidePresence.textContent = rpcStatus.presenceActive
      ? appState.lastConfig.details || 'Presence active'
      : 'Presence inactive';
  }

  // Update presence page connection badge/buttons in-place if currently on presence page
  if (currentPage === 'presence') {
    const connBadge = document.getElementById('rp-conn-badge');
    const connMsg = document.getElementById('rp-conn-message');
    const discBtn = document.getElementById('rp-disconnect-btn');
    const stopBtn = document.getElementById('rp-stop-btn');

    if (connBadge) {
      const color =
        rpcStatus.status === 'connected'
          ? 'text-status-success'
          : rpcStatus.status === 'connecting'
            ? 'text-status-warning'
            : 'text-status-error';
      const text =
        rpcStatus.status === 'connected'
          ? 'Connected'
          : rpcStatus.status === 'connecting'
            ? 'Connecting...'
            : rpcStatus.status === 'error'
              ? 'Error'
              : 'Disconnected';
      connBadge.className = `inline-flex items-center gap-1.5 text-xs font-medium ${color}`;
      connBadge.innerHTML = `<span class="w-2 h-2 rounded-full ${dotClass}"></span><span>${text}</span>`;
    }
    if (connMsg) connMsg.textContent = rpcStatus.message || '';
    if (discBtn) discBtn.disabled = rpcStatus.status !== 'connected';
    if (stopBtn) stopBtn.disabled = !rpcStatus.presenceActive;
  } else if (currentPage === 'dashboard') {
    renderCurrentPage();
  }
}

function renderCurrentPage() {
  const container = document.getElementById('page-container');
  if (!container) return;

  document.querySelectorAll('[data-nav]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.nav === currentPage);
  });

  const renderer = PAGES[currentPage] || PAGES.dashboard;
  renderer(container, {
    state: appState,
    rpcStatus,
    appVersion,
    actions,
  });
}

const actions = {
  navigate(page) {
    if (!PAGES[page]) return;
    currentPage = page;
    renderCurrentPage();
  },

  updateConfigField(field, value) {
    appState.lastConfig[field] = value;
    clearTimeout(saveDebounceTimer);
    saveDebounceTimer = setTimeout(() => {
      window.minidc.store.saveLastConfig(appState.lastConfig);
    }, 250);
  },

  async connectDiscord() {
    const clientId = (appState.lastConfig.clientId || '').trim();
    if (!clientId) {
      showToast('Enter a Discord Application Client ID first.', 'warning');
      if (currentPage !== 'presence') actions.navigate('presence');
      return;
    }
    const res = await window.minidc.discord.connect(clientId);
    if (res.ok) {
      rpcStatus = res.status;
      showToast(`Connected to Discord (${res.status.appName || clientId})`, 'success');
    } else {
      if (res.status) rpcStatus = res.status;
      showToast(res.error || 'Failed to connect to Discord.', 'error');
    }
    updateGlobalStatusIndicators();
  },

  async disconnectDiscord() {
    const res = await window.minidc.discord.disconnect();
    if (res.ok) {
      rpcStatus = res.status;
      showToast('Disconnected from Discord.', 'info');
    } else {
      showToast(res.error || 'Failed to disconnect.', 'error');
    }
    updateGlobalStatusIndicators();
  },

  async startPresence() {
    const clientId = (appState.lastConfig.clientId || '').trim();
    if (!clientId) {
      showToast('Discord Application Client ID is required.', 'warning');
      if (currentPage !== 'presence') actions.navigate('presence');
      return;
    }
    const res = await window.minidc.discord.startPresence(appState.lastConfig);
    if (res.ok) {
      rpcStatus = res.status;
      showToast('Rich Presence started!', 'success');
      if (currentPage === 'presence' || currentPage === 'dashboard') {
        renderCurrentPage();
      }
    } else {
      if (res.status) rpcStatus = res.status;
      showToast(res.error || 'Could not start Rich Presence.', 'error');
    }
    updateGlobalStatusIndicators();
  },

  async stopPresence() {
    const res = await window.minidc.discord.stopPresence();
    if (res.ok) {
      rpcStatus = res.status;
      showToast('Rich Presence stopped and cleared.', 'info');
      if (currentPage === 'presence' || currentPage === 'dashboard') {
        renderCurrentPage();
      }
    } else {
      showToast(res.error || 'Failed to stop Rich Presence.', 'error');
    }
    updateGlobalStatusIndicators();
  },

  promptSavePreset() {
    openInputModal({
      title: 'Save Preset',
      label: 'Preset Name',
      placeholder: 'e.g. Coding Session, Late Night Music',
      confirmText: 'Save Preset',
      onConfirm: async (name) => {
        const res = await window.minidc.store.savePreset({
          name,
          config: appState.lastConfig,
        });
        if (res.ok) {
          appState = res.state;
          showToast(`Saved preset "${res.preset.name}".`, 'success');
          if (currentPage === 'presets' || currentPage === 'dashboard') {
            renderCurrentPage();
          }
        } else {
          showToast(res.error || 'Could not save preset.', 'error');
        }
      },
    });
  },

  async applyPreset(id, andStart = false) {
    const preset = appState.presets.find((p) => p.id === id);
    if (!preset) {
      showToast('Preset not found.', 'error');
      return;
    }
    appState.lastConfig = { ...preset.config };
    await window.minidc.store.saveLastConfig(appState.lastConfig);
    const usedRes = await window.minidc.store.markPresetUsed(id);
    if (usedRes.ok) {
      appState.recentPresetIds = usedRes.recentPresetIds;
    }

    if (andStart) {
      await actions.startPresence();
    } else {
      showToast(`Loaded preset "${preset.name}".`, 'info');
      actions.navigate('presence');
    }
  },

  promptRenamePreset(id) {
    const preset = appState.presets.find((p) => p.id === id);
    if (!preset) return;
    openInputModal({
      title: 'Rename Preset',
      label: 'New Preset Name',
      initialValue: preset.name,
      confirmText: 'Rename',
      onConfirm: async (newName) => {
        const res = await window.minidc.store.renamePreset(id, newName);
        if (res.ok) {
          appState = res.state;
          showToast(`Renamed preset to "${newName}".`, 'success');
          renderCurrentPage();
        } else {
          showToast(res.error || 'Could not rename preset.', 'error');
        }
      },
    });
  },

  confirmDeletePreset(id) {
    const preset = appState.presets.find((p) => p.id === id);
    if (!preset) return;
    openConfirmModal({
      title: 'Delete Preset',
      message: `Are you sure you want to delete "${preset.name}"? This action cannot be undone.`,
      confirmText: 'Delete',
      danger: true,
      onConfirm: async () => {
        const res = await window.minidc.store.deletePreset(id);
        if (res.ok) {
          appState = res.state;
          showToast('Preset deleted.', 'info');
          renderCurrentPage();
        } else {
          showToast(res.error || 'Could not delete preset.', 'error');
        }
      },
    });
  },

  async updateSettings(partial) {
    const res = await window.minidc.store.saveSettings(partial);
    if (res.ok) {
      appState.settings = res.settings;
      applyTheme(appState.settings.theme);
      showToast('Settings saved.', 'success', 2000);
      if (currentPage === 'settings') renderCurrentPage();
    } else {
      showToast(res.error || 'Could not save settings.', 'error');
    }
  },

  confirmClearAll() {
    openConfirmModal({
      title: 'Clear Saved Configurations',
      message:
        'This will permanently delete all saved presets, clear your current Rich Presence fields, and reset all settings to default.',
      confirmText: 'Clear Everything',
      danger: true,
      onConfirm: async () => {
        const res = await window.minidc.store.clearAll();
        if (res.ok) {
          appState = res.state;
          applyTheme(appState.settings.theme);
          showToast('All saved configurations cleared.', 'info');
          renderCurrentPage();
        }
      },
    });
  },

  resetFields() {
    const clientId = appState.lastConfig.clientId;
    appState.lastConfig = {
      clientId,
      activityType: 0,
      details: '',
      state: '',
      largeImageKey: '',
      largeImageText: '',
      smallImageKey: '',
      smallImageText: '',
      partySize: '',
      partyMax: '',
      partyId: '',
      startTimestamp: '',
      endTimestamp: '',
      joinSecret: '',
      matchSecret: '',
    };
    window.minidc.store.saveLastConfig(appState.lastConfig);
    showToast('Activity fields cleared.', 'info', 2000);
    renderCurrentPage();
  },

  openExternal(url) {
    window.minidc.app.openExternal(url);
  },
};

async function init() {
  refreshIcons();

  // Window controls
  document.getElementById('btn-win-min')?.addEventListener('click', () => window.minidc.app.minimizeWindow());
  document.getElementById('btn-win-max')?.addEventListener('click', () => window.minidc.app.maximizeWindow());
  document.getElementById('btn-win-close')?.addEventListener('click', () => window.minidc.app.closeWindow());

  // Sidebar navigation
  document.querySelectorAll('[data-nav]').forEach((btn) => {
    btn.addEventListener('click', () => actions.navigate(btn.dataset.nav));
  });

  // Load initial state
  try {
    const [loadedState, loadedStatus, version] = await Promise.all([
      window.minidc.store.getState(),
      window.minidc.discord.getStatus(),
      window.minidc.app.getVersion(),
    ]);
    appState = loadedState;
    rpcStatus = loadedStatus;
    appVersion = version || '1.0.0';
  } catch (err) {
    showToast('Failed to load application state.', 'error');
  }

  applyTheme(appState.settings.theme);

  // Listen for system theme changes
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    if (appState.settings.theme === 'system') {
      applyTheme('system');
    }
  });

  // Listen for Discord RPC status updates from main process
  window.minidc.discord.onStatusChange((nextStatus) => {
    const prevStatus = rpcStatus.status;
    rpcStatus = nextStatus;
    updateGlobalStatusIndicators();

    if (prevStatus === 'connected' && nextStatus.status !== 'connected') {
      showToast(nextStatus.message || 'Discord disconnected.', 'warning');
    }
  });

  // Live elapsed timer tick
  setInterval(() => {
    updatePreviewTimerDom(appState.lastConfig, rpcStatus);
  }, 1000);

  updateGlobalStatusIndicators();
  renderCurrentPage();
}

document.addEventListener('DOMContentLoaded', init);
