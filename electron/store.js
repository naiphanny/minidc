const fs = require('fs');
const path = require('path');
const { app } = require('electron');

const DEFAULT_CONFIG = {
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
};

const DEFAULT_SETTINGS = {
  launchOnStartup: false,
  minimizeToTray: true,
  startMinimized: false,
  theme: 'dark', // 'dark' | 'light' | 'system'
};

const DEFAULT_STORE = {
  lastConfig: { ...DEFAULT_CONFIG },
  presets: [],
  recentPresetIds: [],
  settings: { ...DEFAULT_SETTINGS },
};

function getStorePath() {
  return path.join(app.getPath('userData'), 'minidc-data.json');
}

function sanitizeConfig(raw = {}) {
  const str = (v, max = 256) => (typeof v === 'string' ? v.slice(0, max) : '');
  const numStr = (v) => {
    if (v === '' || v === null || v === undefined) return '';
    const n = String(v).trim();
    return n.slice(0, 32);
  };
  const validTypes = [0, 2, 3, 5];
  const activityType = validTypes.includes(Number(raw.activityType)) ? Number(raw.activityType) : 0;

  return {
    clientId: str(raw.clientId, 32).replace(/\s+/g, ''),
    activityType,
    details: str(raw.details, 128),
    state: str(raw.state, 128),
    largeImageKey: str(raw.largeImageKey, 256),
    largeImageText: str(raw.largeImageText, 128),
    smallImageKey: str(raw.smallImageKey, 256),
    smallImageText: str(raw.smallImageText, 128),
    partySize: numStr(raw.partySize),
    partyMax: numStr(raw.partyMax),
    partyId: str(raw.partyId, 128),
    startTimestamp: str(raw.startTimestamp, 64),
    endTimestamp: str(raw.endTimestamp, 64),
    joinSecret: str(raw.joinSecret, 128),
    matchSecret: str(raw.matchSecret, 128),
  };
}

function sanitizeSettings(raw = {}) {
  const validThemes = ['dark', 'light', 'system'];
  return {
    launchOnStartup: Boolean(raw.launchOnStartup),
    minimizeToTray: raw.minimizeToTray !== undefined ? Boolean(raw.minimizeToTray) : true,
    startMinimized: Boolean(raw.startMinimized),
    theme: validThemes.includes(raw.theme) ? raw.theme : 'dark',
  };
}

class AppStore {
  constructor() {
    this.data = this._load();
  }

  _load() {
    const filePath = getStorePath();
    try {
      if (!fs.existsSync(filePath)) {
        return JSON.parse(JSON.stringify(DEFAULT_STORE));
      }
      const raw = fs.readFileSync(filePath, 'utf8');
      const parsed = JSON.parse(raw);
      return {
        lastConfig: sanitizeConfig(parsed.lastConfig),
        presets: Array.isArray(parsed.presets)
          ? parsed.presets
              .filter((p) => p && typeof p.id === 'string' && typeof p.name === 'string')
              .map((p) => ({
                id: p.id.slice(0, 64),
                name: p.name.slice(0, 80),
                config: sanitizeConfig(p.config),
                createdAt: Number(p.createdAt) || Date.now(),
                updatedAt: Number(p.updatedAt) || Date.now(),
              }))
          : [],
        recentPresetIds: Array.isArray(parsed.recentPresetIds)
          ? parsed.recentPresetIds.filter((id) => typeof id === 'string').slice(0, 6)
          : [],
        settings: sanitizeSettings(parsed.settings),
      };
    } catch (err) {
      console.error('[Store] Failed to read store, using defaults:', err.message);
      return JSON.parse(JSON.stringify(DEFAULT_STORE));
    }
  }

  _save() {
    const filePath = getStorePath();
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const tmpPath = `${filePath}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(this.data, null, 2), 'utf8');
    fs.renameSync(tmpPath, filePath);
  }

  getState() {
    return JSON.parse(JSON.stringify(this.data));
  }

  saveLastConfig(config) {
    this.data.lastConfig = sanitizeConfig(config);
    this._save();
    return this.data.lastConfig;
  }

  getPresets() {
    return [...this.data.presets];
  }

  savePreset({ id, name, config }) {
    const cleanName = String(name || '').trim().slice(0, 80);
    if (!cleanName) {
      throw new Error('Preset name cannot be empty.');
    }
    const now = Date.now();
    const cleanConfig = sanitizeConfig(config);

    if (id) {
      const existing = this.data.presets.find((p) => p.id === id);
      if (existing) {
        existing.name = cleanName;
        existing.config = cleanConfig;
        existing.updatedAt = now;
        this._markRecent(existing.id);
        this._save();
        return existing;
      }
    }

    const preset = {
      id: `preset_${now}_${Math.random().toString(36).slice(2, 7)}`,
      name: cleanName,
      config: cleanConfig,
      createdAt: now,
      updatedAt: now,
    };
    this.data.presets.unshift(preset);
    this._markRecent(preset.id);
    this._save();
    return preset;
  }

  renamePreset(id, newName) {
    const cleanName = String(newName || '').trim().slice(0, 80);
    if (!cleanName) {
      throw new Error('Preset name cannot be empty.');
    }
    const preset = this.data.presets.find((p) => p.id === id);
    if (!preset) {
      throw new Error('Preset not found.');
    }
    preset.name = cleanName;
    preset.updatedAt = Date.now();
    this._save();
    return preset;
  }

  deletePreset(id) {
    const before = this.data.presets.length;
    this.data.presets = this.data.presets.filter((p) => p.id !== id);
    this.data.recentPresetIds = this.data.recentPresetIds.filter((rid) => rid !== id);
    if (this.data.presets.length === before) {
      throw new Error('Preset not found.');
    }
    this._save();
    return true;
  }

  markPresetUsed(id) {
    const exists = this.data.presets.some((p) => p.id === id);
    if (!exists) return this.data.recentPresetIds;
    this._markRecent(id);
    this._save();
    return [...this.data.recentPresetIds];
  }

  _markRecent(id) {
    this.data.recentPresetIds = [
      id,
      ...this.data.recentPresetIds.filter((rid) => rid !== id),
    ].slice(0, 5);
  }

  saveSettings(settings) {
    this.data.settings = sanitizeSettings({ ...this.data.settings, ...settings });
    this._save();
    return this.data.settings;
  }

  clearAll() {
    this.data = JSON.parse(JSON.stringify(DEFAULT_STORE));
    this._save();
    return this.getState();
  }
}

module.exports = {
  AppStore,
  DEFAULT_CONFIG,
  DEFAULT_SETTINGS,
  sanitizeConfig,
  sanitizeSettings,
};
