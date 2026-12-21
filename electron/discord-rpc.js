const RPC = require('discord-rpc');

const ACTIVITY_TYPES = {
  0: 'Playing',
  2: 'Listening',
  3: 'Watching',
  5: 'Competing',
};

function isValidClientId(clientId) {
  return typeof clientId === 'string' && /^\d{17,20}$/.test(clientId.trim());
}

function parseTimestamp(value) {
  if (value === undefined || value === null) return undefined;
  const trimmed = String(value).trim();
  if (!trimmed) return undefined;

  if (trimmed.toLowerCase() === 'now') {
    return Math.floor(Date.now() / 1000);
  }

  if (/^\d+$/.test(trimmed)) {
    const num = Number(trimmed);
    if (!Number.isFinite(num) || num <= 0) return null;
    return num > 1e12 ? Math.floor(num / 1000) : num;
  }

  const parsed = Date.parse(trimmed);
  if (Number.isNaN(parsed) || parsed <= 0) {
    return null;
  }
  return Math.floor(parsed / 1000);
}

function friendlyRpcError(err) {
  const msg = String(err?.message || err || 'Unknown Discord RPC error');
  const lower = msg.toLowerCase();

  if (
    lower.includes('could not connect') ||
    lower.includes('connection closed') ||
    lower.includes('enoent') ||
    lower.includes('econnrefused') ||
    lower.includes('ipc')
  ) {
    return 'Could not connect to Discord. Make sure the Discord desktop client is running.';
  }
  if (lower.includes('timeout')) {
    return 'Connection to Discord timed out. Ensure Discord is open and try again.';
  }
  if (lower.includes('invalid client') || lower.includes('unknown application') || lower.includes('4000')) {
    return 'Invalid Application Client ID. Check your Client ID in the Discord Developer Portal.';
  }
  return msg;
}

class DiscordRpcManager {
  constructor(onStatusChange) {
    this.onStatusChange = typeof onStatusChange === 'function' ? onStatusChange : () => {};
    this.client = null;
    this.status = 'disconnected'; // 'disconnected' | 'connecting' | 'connected' | 'error'
    this.message = 'Not connected to Discord';
    this.clientId = '';
    this.appName = '';
    this.user = null;
    this.presenceActive = false;
    this.activeConfig = null;
    this.presenceStartedAt = null;
    this._manualDisconnect = false;
  }

  getStatus() {
    return {
      status: this.status,
      message: this.message,
      clientId: this.clientId,
      appName: this.appName,
      user: this.user,
      presenceActive: this.presenceActive,
      presenceStartedAt: this.presenceStartedAt,
    };
  }

  _emit(overrides = {}) {
    Object.assign(this, overrides);
    this.onStatusChange(this.getStatus());
  }

  async connect(rawClientId) {
    const clientId = String(rawClientId || '').trim();
    if (!isValidClientId(clientId)) {
      const msg = 'Invalid Application Client ID. It must be a 17–20 digit numeric ID from Discord Developer Portal.';
      this._emit({ status: 'error', message: msg });
      throw new Error(msg);
    }

    if (this.client && this.status === 'connected' && this.clientId === clientId) {
      return this.getStatus();
    }

    await this.disconnect(true);
    this._manualDisconnect = false;

    this._emit({
      status: 'connecting',
      message: 'Connecting to Discord...',
      clientId,
      appName: '',
      user: null,
      presenceActive: false,
      presenceStartedAt: null,
    });

    try {
      RPC.register(clientId);
    } catch {
      // Safe to ignore if already registered
    }

    const client = new RPC.Client({ transport: 'ipc' });
    this.client = client;

    client.on('disconnected', () => {
      if (this.client !== client) return;
      const wasConnected = this.status === 'connected';
      this.client = null;
      this.presenceActive = false;
      this.activeConfig = null;
      this.presenceStartedAt = null;
      if (this._manualDisconnect) {
        this._emit({
          status: 'disconnected',
          message: 'Disconnected from Discord',
          appName: '',
          user: null,
        });
      } else {
        this._emit({
          status: wasConnected ? 'disconnected' : 'error',
          message: wasConnected
            ? 'Discord disconnected unexpectedly.'
            : 'Lost connection to Discord.',
          appName: '',
          user: null,
        });
      }
    });

    try {
      await new Promise((resolve, reject) => {
        const timeout = setTimeout(() => {
          reject(new Error('RPC_CONNECTION_TIMEOUT'));
        }, 12000);

        client.once('ready', () => {
          clearTimeout(timeout);
          resolve();
        });

        client.login({ clientId }).catch((err) => {
          clearTimeout(timeout);
          reject(err);
        });
      });

      const appName = client.application?.name || `App ${clientId}`;
      const user = client.user
        ? {
            id: client.user.id,
            username: client.user.username,
            globalName: client.user.global_name || client.user.username,
            avatar: client.user.avatar || null,
          }
        : null;

      this._emit({
        status: 'connected',
        message: `Connected as ${appName}`,
        clientId,
        appName,
        user,
      });

      return this.getStatus();
    } catch (err) {
      try {
        await client.destroy();
      } catch {
        // Ignore cleanup errors
      }
      if (this.client === client) {
        this.client = null;
      }
      const friendly = friendlyRpcError(err);
      this._emit({
        status: 'error',
        message: friendly,
        appName: '',
        user: null,
        presenceActive: false,
        presenceStartedAt: null,
      });
      throw new Error(friendly);
    }
  }

  async disconnect(silent = false) {
    this._manualDisconnect = true;
    const client = this.client;
    this.client = null;
    this.presenceActive = false;
    this.activeConfig = null;
    this.presenceStartedAt = null;

    if (client) {
      try {
        await client.clearActivity(process.pid).catch(() => {});
        await client.destroy().catch(() => {});
      } catch {
        // Ignore cleanup errors
      }
    }

    if (!silent) {
      this._emit({
        status: 'disconnected',
        message: 'Disconnected from Discord',
        appName: '',
        user: null,
      });
    }
    return this.getStatus();
  }

  buildActivityPayload(config) {
    const details = (config.details || '').trim();
    const state = (config.state || '').trim();
    const largeImageKey = (config.largeImageKey || '').trim();
    const largeImageText = (config.largeImageText || '').trim();
    const smallImageKey = (config.smallImageKey || '').trim();
    const smallImageText = (config.smallImageText || '').trim();
    const joinSecret = (config.joinSecret || '').trim();
    const matchSecret = (config.matchSecret || '').trim();
    const partyId = (config.partyId || '').trim();

    const hasPartySize = config.partySize !== '' && config.partySize !== undefined;
    const hasPartyMax = config.partyMax !== '' && config.partyMax !== undefined;

    let party;
    if (hasPartySize || hasPartyMax) {
      const size = Number(config.partySize);
      const max = Number(config.partyMax);
      if (!Number.isInteger(size) || size < 1 || !Number.isInteger(max) || max < 1) {
        throw new Error('Party Size and Party Max must both be positive whole numbers.');
      }
      if (size > max) {
        throw new Error('Party Size cannot be greater than Party Max.');
      }
      party = {
        id: partyId || `minidc_party_${Date.now()}`,
        size: [size, max],
      };
    }

    const startTs = parseTimestamp(config.startTimestamp);
    if (startTs === null) {
      throw new Error('Invalid Start Timestamp. Use "now", a Unix timestamp, or a valid date/time.');
    }
    const endTs = parseTimestamp(config.endTimestamp);
    if (endTs === null) {
      throw new Error('Invalid End Timestamp. Use a Unix timestamp or a valid date/time.');
    }
    if (startTs && endTs && endTs < startTs) {
      throw new Error('End Timestamp cannot be earlier than Start Timestamp.');
    }

    const hasContent =
      details ||
      state ||
      largeImageKey ||
      smallImageKey ||
      startTs ||
      endTs ||
      party;

    if (!hasContent) {
      throw new Error('Add at least one Rich Presence field (Details, State, Image, or Timestamp) before starting.');
    }

    const validTypes = [0, 2, 3, 5];
    const type = validTypes.includes(Number(config.activityType)) ? Number(config.activityType) : 0;

    const activity = {
      type,
      instance: false,
    };

    if (details) activity.details = details.slice(0, 128);
    if (state) activity.state = state.slice(0, 128);

    if (startTs || endTs) {
      activity.timestamps = {};
      if (startTs) activity.timestamps.start = startTs;
      if (endTs) activity.timestamps.end = endTs;
    }

    if (largeImageKey || smallImageKey) {
      activity.assets = {};
      if (largeImageKey) {
        activity.assets.large_image = largeImageKey.slice(0, 256);
        if (largeImageText) activity.assets.large_text = largeImageText.slice(0, 128);
      }
      if (smallImageKey) {
        activity.assets.small_image = smallImageKey.slice(0, 256);
        if (smallImageText) activity.assets.small_text = smallImageText.slice(0, 128);
      }
    }

    if (party) {
      activity.party = party;
    }

    if (joinSecret || matchSecret) {
      activity.secrets = {};
      if (joinSecret) activity.secrets.join = joinSecret.slice(0, 128);
      if (matchSecret) activity.secrets.match = matchSecret.slice(0, 128);
    }

    return activity;
  }

  async startPresence(config) {
    if (!config || !isValidClientId(config.clientId)) {
      throw new Error('A valid Discord Application Client ID is required.');
    }

    const clientId = config.clientId.trim();
    if (!this.client || this.status !== 'connected' || this.clientId !== clientId) {
      await this.connect(clientId);
    }

    const activity = this.buildActivityPayload(config);

    try {
      await this.client.request('SET_ACTIVITY', {
        pid: process.pid,
        activity,
      });

      const startedAt = activity.timestamps?.start
        ? activity.timestamps.start * 1000
        : Date.now();

      this._emit({
        presenceActive: true,
        activeConfig: { ...config, clientId },
        presenceStartedAt: startedAt,
        message: `Presence active (${ACTIVITY_TYPES[activity.type] || 'Playing'})`,
      });

      return this.getStatus();
    } catch (err) {
      const friendly = friendlyRpcError(err);
      this._emit({
        presenceActive: false,
        message: friendly,
      });
      throw new Error(friendly);
    }
  }

  async stopPresence() {
    if (!this.client || this.status !== 'connected') {
      this._emit({
        presenceActive: false,
        activeConfig: null,
        presenceStartedAt: null,
      });
      return this.getStatus();
    }

    try {
      await this.client.clearActivity(process.pid);
      this._emit({
        presenceActive: false,
        activeConfig: null,
        presenceStartedAt: null,
        message: `Connected as ${this.appName || this.clientId}`,
      });
      return this.getStatus();
    } catch (err) {
      const friendly = friendlyRpcError(err);
      throw new Error(friendly);
    }
  }

  async destroy() {
    await this.disconnect(true);
  }
}

module.exports = {
  DiscordRpcManager,
  isValidClientId,
  ACTIVITY_TYPES,
};
