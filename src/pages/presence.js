import { escapeHtml } from '../utils/format.js';
import { mountPreview } from '../components/preview.js';
import { refreshIcons } from '../utils/icons.js';

function getConnectionMeta(status) {
  switch (status) {
    case 'connected':
      return { dot: 'bg-status-success', text: 'Connected', color: 'text-status-success' };
    case 'connecting':
      return { dot: 'bg-status-warning animate-pulse', text: 'Connecting...', color: 'text-status-warning' };
    case 'error':
      return { dot: 'bg-status-error', text: 'Error', color: 'text-status-error' };
    default:
      return { dot: 'bg-status-error', text: 'Disconnected', color: 'text-status-error' };
  }
}

export function renderPresence(container, ctx) {
  const { state, rpcStatus, actions } = ctx;
  const c = state.lastConfig;
  const conn = getConnectionMeta(rpcStatus.status);

  container.innerHTML = `
    <div class="max-w-6xl mx-auto space-y-6 page-enter">
      <!-- Page Header -->
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl font-semibold tracking-tight text-txt-primary">Rich Presence</h1>
          <p class="text-sm text-txt-secondary mt-0.5">Configure your Discord application and customize your activity status.</p>
        </div>
        <div class="flex items-center gap-2.5">
          <button id="rp-save-preset-btn" class="btn-secondary">
            <i data-lucide="bookmark-plus" class="w-4 h-4"></i>
            <span>Save Preset</span>
          </button>
          <button id="rp-start-btn" class="btn-success">
            <i data-lucide="play" class="w-4 h-4"></i>
            <span>START</span>
          </button>
          <button id="rp-stop-btn" class="btn-danger" ${rpcStatus.presenceActive ? '' : 'disabled'}>
            <i data-lucide="square" class="w-4 h-4"></i>
            <span>STOP</span>
          </button>
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <!-- Left Form Column -->
        <div class="lg:col-span-7 space-y-5">
          <!-- A. Discord Configuration -->
          <section class="card space-y-4">
            <div class="flex items-center justify-between">
              <div class="flex items-center gap-2">
                <i data-lucide="plug" class="w-4 h-4 text-accent"></i>
                <h2 class="text-sm font-semibold text-txt-primary">Discord Configuration</h2>
              </div>
              <span id="rp-conn-badge" class="inline-flex items-center gap-1.5 text-xs font-medium ${conn.color}">
                <span class="w-2 h-2 rounded-full ${conn.dot}"></span>
                <span>${conn.text}</span>
              </span>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
              <div class="sm:col-span-7">
                <label class="input-label" for="input-client-id">Discord Application Client ID</label>
                <input
                  id="input-client-id"
                  data-field="clientId"
                  type="text"
                  class="input-field font-mono"
                  placeholder="e.g. 1234567890123456789"
                  value="${escapeHtml(c.clientId)}"
                />
              </div>
              <div class="sm:col-span-5 flex gap-2">
                <button id="rp-connect-btn" class="btn-primary flex-1 text-xs py-2.5">
                  <i data-lucide="link" class="w-3.5 h-3.5"></i>
                  Connect
                </button>
                <button id="rp-disconnect-btn" class="btn-secondary text-xs py-2.5 px-3" ${rpcStatus.status === 'connected' ? '' : 'disabled'}>
                  Disconnect
                </button>
              </div>
            </div>
            <p id="rp-conn-message" class="text-xs text-txt-secondary">${escapeHtml(rpcStatus.message || 'Use your Application Client ID from the Discord Developer Portal. Never share personal user tokens.')}</p>
          </section>

          <!-- Application Information -->
          <section class="card space-y-4">
            <div class="flex items-center gap-2">
              <i data-lucide="app-window" class="w-4 h-4 text-accent"></i>
              <h2 class="text-sm font-semibold text-txt-primary">Application Information</h2>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label class="input-label" for="input-app-client-id-mirror">Application Client ID</label>
                <input
                  id="input-app-client-id-mirror"
                  type="text"
                  class="input-field font-mono opacity-80"
                  placeholder="Synced with Client ID above"
                  value="${escapeHtml(c.clientId)}"
                  readonly
                />
              </div>
              <div>
                <label class="input-label" for="input-activity-type">Activity Type</label>
                <select id="input-activity-type" data-field="activityType" class="input-field">
                  <option value="0" ${Number(c.activityType) === 0 ? 'selected' : ''}>Playing</option>
                  <option value="3" ${Number(c.activityType) === 3 ? 'selected' : ''}>Watching</option>
                  <option value="2" ${Number(c.activityType) === 2 ? 'selected' : ''}>Listening</option>
                  <option value="5" ${Number(c.activityType) === 5 ? 'selected' : ''}>Competing</option>
                </select>
              </div>
            </div>
          </section>

          <!-- Activity Details -->
          <section class="card space-y-4">
            <div class="flex items-center gap-2">
              <i data-lucide="text" class="w-4 h-4 text-accent"></i>
              <h2 class="text-sm font-semibold text-txt-primary">Activity Details</h2>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label class="input-label" for="input-details">Details (First line)</label>
                <input
                  id="input-details"
                  data-field="details"
                  type="text"
                  maxlength="128"
                  class="input-field"
                  placeholder="e.g. Working on minidc"
                  value="${escapeHtml(c.details)}"
                />
              </div>
              <div>
                <label class="input-label" for="input-state">State (Second line)</label>
                <input
                  id="input-state"
                  data-field="state"
                  type="text"
                  maxlength="128"
                  class="input-field"
                  placeholder="e.g. Building desktop app"
                  value="${escapeHtml(c.state)}"
                />
              </div>
            </div>
          </section>

          <!-- Images -->
          <section class="card space-y-4">
            <div class="flex items-center gap-2">
              <i data-lucide="image" class="w-4 h-4 text-accent"></i>
              <h2 class="text-sm font-semibold text-txt-primary">Images & Tooltips</h2>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label class="input-label" for="input-large-key">Large Image Key / URL</label>
                <input
                  id="input-large-key"
                  data-field="largeImageKey"
                  type="text"
                  class="input-field"
                  placeholder="Asset key or https://..."
                  value="${escapeHtml(c.largeImageKey)}"
                />
              </div>
              <div>
                <label class="input-label" for="input-large-text">Large Image Text (Tooltip)</label>
                <input
                  id="input-large-text"
                  data-field="largeImageText"
                  type="text"
                  maxlength="128"
                  class="input-field"
                  placeholder="Hover tooltip text"
                  value="${escapeHtml(c.largeImageText)}"
                />
              </div>
              <div>
                <label class="input-label" for="input-small-key">Small Image Key / URL</label>
                <input
                  id="input-small-key"
                  data-field="smallImageKey"
                  type="text"
                  class="input-field"
                  placeholder="Asset key or https://..."
                  value="${escapeHtml(c.smallImageKey)}"
                />
              </div>
              <div>
                <label class="input-label" for="input-small-text">Small Image Text (Tooltip)</label>
                <input
                  id="input-small-text"
                  data-field="smallImageText"
                  type="text"
                  maxlength="128"
                  class="input-field"
                  placeholder="Hover tooltip text"
                  value="${escapeHtml(c.smallImageText)}"
                />
              </div>
            </div>
          </section>

          <!-- Additional Settings -->
          <section class="card space-y-4">
            <div class="flex items-center gap-2">
              <i data-lucide="sliders" class="w-4 h-4 text-accent"></i>
              <h2 class="text-sm font-semibold text-txt-primary">Additional Settings</h2>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label class="input-label" for="input-party-size">Party Size</label>
                <input
                  id="input-party-size"
                  data-field="partySize"
                  type="number"
                  min="1"
                  class="input-field"
                  placeholder="e.g. 2"
                  value="${escapeHtml(c.partySize)}"
                />
              </div>
              <div>
                <label class="input-label" for="input-party-max">Party Max Size</label>
                <input
                  id="input-party-max"
                  data-field="partyMax"
                  type="number"
                  min="1"
                  class="input-field"
                  placeholder="e.g. 5"
                  value="${escapeHtml(c.partyMax)}"
                />
              </div>
              <div>
                <label class="input-label" for="input-party-id">Party ID (Optional)</label>
                <input
                  id="input-party-id"
                  data-field="partyId"
                  type="text"
                  class="input-field"
                  placeholder="Auto-generated if blank"
                  value="${escapeHtml(c.partyId)}"
                />
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <div class="flex items-center justify-between mb-1.5">
                  <label class="text-xs font-medium text-txt-secondary" for="input-start-ts">Start Timestamp</label>
                  <button type="button" id="btn-ts-now" class="text-[11px] text-accent hover:underline font-medium">Set to Now</button>
                </div>
                <input
                  id="input-start-ts"
                  data-field="startTimestamp"
                  type="text"
                  class="input-field font-mono"
                  placeholder='"now" or Unix timestamp'
                  value="${escapeHtml(c.startTimestamp)}"
                />
              </div>
              <div>
                <label class="input-label" for="input-end-ts">End Timestamp</label>
                <input
                  id="input-end-ts"
                  data-field="endTimestamp"
                  type="text"
                  class="input-field font-mono"
                  placeholder="Unix timestamp (optional)"
                  value="${escapeHtml(c.endTimestamp)}"
                />
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label class="input-label" for="input-join-secret">Join Secret (Optional)</label>
                <input
                  id="input-join-secret"
                  data-field="joinSecret"
                  type="text"
                  class="input-field font-mono"
                  placeholder="Optional join secret"
                  value="${escapeHtml(c.joinSecret)}"
                />
              </div>
              <div>
                <label class="input-label" for="input-match-secret">Match Secret (Optional)</label>
                <input
                  id="input-match-secret"
                  data-field="matchSecret"
                  type="text"
                  class="input-field font-mono"
                  placeholder="Optional match secret"
                  value="${escapeHtml(c.matchSecret)}"
                />
              </div>
            </div>
          </section>
        </div>

        <!-- Right Sticky Live Preview -->
        <div class="lg:col-span-5 lg:sticky lg:top-0 space-y-4">
          <div class="card space-y-4">
            <div class="flex items-center justify-between">
              <div class="flex items-center gap-2">
                <i data-lucide="eye" class="w-4 h-4 text-accent"></i>
                <h2 class="text-sm font-semibold text-txt-primary">Live Preview</h2>
              </div>
              <span class="text-[11px] text-txt-secondary">Updates automatically</span>
            </div>

            <div id="rp-preview-mount"></div>

            <div class="pt-2 border-t border-border-subtle flex items-center justify-between text-xs text-txt-secondary">
              <span>Changes are auto-saved locally.</span>
              <button id="rp-reset-fields-btn" class="text-txt-secondary hover:text-status-error transition-colors">Clear fields</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;

  const previewMount = document.getElementById('rp-preview-mount');
  mountPreview(previewMount, state.lastConfig, rpcStatus);
  refreshIcons(container);

  const clientMirror = document.getElementById('input-app-client-id-mirror');

  container.querySelectorAll('[data-field]').forEach((el) => {
    const eventName = el.tagName === 'SELECT' ? 'change' : 'input';
    el.addEventListener(eventName, () => {
      const field = el.dataset.field;
      const val = field === 'activityType' ? Number(el.value) : el.value;
      actions.updateConfigField(field, val);
      if (field === 'clientId' && clientMirror) {
        clientMirror.value = val;
      }
      mountPreview(previewMount, state.lastConfig, ctx.rpcStatus);
    });
  });

  document.getElementById('btn-ts-now')?.addEventListener('click', () => {
    const tsInput = document.getElementById('input-start-ts');
    const nowSec = String(Math.floor(Date.now() / 1000));
    if (tsInput) tsInput.value = nowSec;
    actions.updateConfigField('startTimestamp', nowSec);
    mountPreview(previewMount, state.lastConfig, ctx.rpcStatus);
  });

  document.getElementById('rp-connect-btn')?.addEventListener('click', () => actions.connectDiscord());
  document.getElementById('rp-disconnect-btn')?.addEventListener('click', () => actions.disconnectDiscord());
  document.getElementById('rp-start-btn')?.addEventListener('click', () => actions.startPresence());
  document.getElementById('rp-stop-btn')?.addEventListener('click', () => actions.stopPresence());
  document.getElementById('rp-save-preset-btn')?.addEventListener('click', () => actions.promptSavePreset());
  document.getElementById('rp-reset-fields-btn')?.addEventListener('click', () => actions.resetFields());
}
