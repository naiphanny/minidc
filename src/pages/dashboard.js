import { ACTIVITY_LABELS, escapeHtml } from '../utils/format.js';
import { mountPreview } from '../components/preview.js';
import { refreshIcons } from '../utils/icons.js';

function getStatusBadge(status) {
  switch (status) {
    case 'connected':
      return { dot: 'bg-status-success', text: 'Connected', pill: 'text-status-success bg-status-success/10 border-status-success/30' };
    case 'connecting':
      return { dot: 'bg-status-warning animate-pulse', text: 'Connecting', pill: 'text-status-warning bg-status-warning/10 border-status-warning/30' };
    case 'error':
      return { dot: 'bg-status-error', text: 'Error', pill: 'text-status-error bg-status-error/10 border-status-error/30' };
    default:
      return { dot: 'bg-status-error', text: 'Disconnected', pill: 'text-status-error bg-status-error/10 border-status-error/30' };
  }
}

export function renderDashboard(container, ctx) {
  const { state, rpcStatus, actions } = ctx;
  const config = state.lastConfig;
  const badge = getStatusBadge(rpcStatus.status);

  const recentPresets = state.recentPresetIds
    .map((id) => state.presets.find((p) => p.id === id))
    .filter(Boolean);
  const displayPresets = recentPresets.length > 0 ? recentPresets : state.presets.slice(0, 4);

  container.innerHTML = `
    <div class="max-w-5xl mx-auto space-y-6 page-enter">
      <!-- Header -->
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl font-semibold tracking-tight text-txt-primary">Dashboard</h1>
          <p class="text-sm text-txt-secondary mt-0.5">Monitor your Discord RPC connection and control your active presence.</p>
        </div>
        <div class="flex items-center gap-2.5">
          <button id="dash-start-btn" class="btn-success">
            <i data-lucide="play" class="w-4 h-4"></i>
            <span>Start Presence</span>
          </button>
          <button id="dash-stop-btn" class="btn-danger" ${rpcStatus.presenceActive ? '' : 'disabled'}>
            <i data-lucide="square" class="w-4 h-4"></i>
            <span>Stop</span>
          </button>
        </div>
      </div>

      <!-- Top Stats Grid -->
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <!-- Connection Card -->
        <div class="card flex flex-col justify-between gap-4">
          <div class="flex items-start justify-between gap-3">
            <div class="space-y-1">
              <span class="text-xs font-medium uppercase tracking-wider text-txt-secondary">Discord Connection</span>
              <div class="flex items-center gap-2.5 pt-1">
                <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${badge.pill}">
                  <span class="w-2 h-2 rounded-full ${badge.dot}"></span>
                  ${badge.text}
                </span>
                ${
                  rpcStatus.appName
                    ? `<span class="text-sm font-medium text-txt-primary truncate">${escapeHtml(rpcStatus.appName)}</span>`
                    : ''
                }
              </div>
              <p class="text-xs text-txt-secondary pt-1">${escapeHtml(rpcStatus.message || 'Ready to connect')}</p>
            </div>
            <div class="w-10 h-10 rounded-xl bg-accent-muted flex items-center justify-center text-accent shrink-0">
              <i data-lucide="plug-zap" class="w-5 h-5"></i>
            </div>
          </div>

          <div class="flex items-center gap-2 pt-2 border-t border-border-subtle">
            ${
              rpcStatus.status === 'connected'
                ? `<button id="dash-disconnect-btn" class="btn-secondary text-xs py-1.5 px-3">
                    <i data-lucide="unplug" class="w-3.5 h-3.5"></i>
                    Disconnect
                  </button>`
                : `<button id="dash-connect-btn" class="btn-primary text-xs py-1.5 px-3">
                    <i data-lucide="link" class="w-3.5 h-3.5"></i>
                    Connect Discord
                  </button>`
            }
            <button id="dash-edit-btn" class="btn-ghost text-xs py-1.5 px-3">
              <i data-lucide="sliders-horizontal" class="w-3.5 h-3.5"></i>
              Configure
            </button>
          </div>
        </div>

        <!-- Activity Status Card -->
        <div class="card flex flex-col justify-between gap-4">
          <div class="flex items-start justify-between gap-3">
            <div class="space-y-1 min-w-0">
              <span class="text-xs font-medium uppercase tracking-wider text-txt-secondary">Current Activity</span>
              <div class="flex items-center gap-2 pt-1">
                <span class="w-2 h-2 rounded-full ${rpcStatus.presenceActive ? 'bg-status-success animate-pulse' : 'bg-txt-muted'}"></span>
                <span class="text-base font-semibold text-txt-primary">
                  ${rpcStatus.presenceActive ? 'Rich Presence Active' : 'Inactive'}
                </span>
              </div>
              <p class="text-xs text-txt-secondary truncate">
                ${
                  config.details
                    ? `${escapeHtml(ACTIVITY_LABELS[config.activityType] || 'Playing')}: ${escapeHtml(config.details)}`
                    : 'No activity details configured yet.'
                }
              </p>
            </div>
            <div class="w-10 h-10 rounded-xl bg-bg-elevated flex items-center justify-center text-txt-secondary shrink-0">
              <i data-lucide="activity" class="w-5 h-5"></i>
            </div>
          </div>

          <div class="flex items-center justify-between text-xs text-txt-secondary pt-2 border-t border-border-subtle">
            <span>Client ID: <span class="font-mono text-txt-primary">${escapeHtml(config.clientId || 'Not set')}</span></span>
            <span>${state.presets.length} saved preset${state.presets.length === 1 ? '' : 's'}</span>
          </div>
        </div>
      </div>

      <!-- Preview + Recent Presets -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div class="lg:col-span-5 space-y-3">
          <div class="flex items-center justify-between">
            <h2 class="text-sm font-semibold text-txt-primary">Activity Preview</h2>
            <button id="dash-goto-presence" class="text-xs text-accent hover:underline">Edit Presence</button>
          </div>
          <div id="dash-preview-mount"></div>
        </div>

        <div class="lg:col-span-7 space-y-3">
          <div class="flex items-center justify-between">
            <h2 class="text-sm font-semibold text-txt-primary">Recently Used Presets</h2>
            <button id="dash-goto-presets" class="text-xs text-accent hover:underline">View All</button>
          </div>

          ${
            displayPresets.length === 0
              ? `<div class="card text-center py-10 space-y-2">
                  <i data-lucide="bookmark-plus" class="w-8 h-8 text-txt-muted mx-auto"></i>
                  <p class="text-sm font-medium text-txt-primary">No presets saved yet</p>
                  <p class="text-xs text-txt-secondary">Configure your Rich Presence and save it as a preset for one-click switching.</p>
                </div>`
              : `<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  ${displayPresets
                    .map(
                      (p) => `
                      <div class="card p-4 flex flex-col justify-between gap-3 hover:border-border-strong">
                        <div class="min-w-0">
                          <div class="flex items-center justify-between gap-2">
                            <h3 class="text-sm font-semibold text-txt-primary truncate">${escapeHtml(p.name)}</h3>
                            <span class="text-[10px] px-2 py-0.5 rounded-full bg-bg-elevated text-txt-secondary shrink-0">
                              ${escapeHtml(ACTIVITY_LABELS[p.config.activityType] || 'Playing')}
                            </span>
                          </div>
                          <p class="text-xs text-txt-secondary truncate mt-1">${escapeHtml(p.config.details || 'No details')}</p>
                          <p class="text-[11px] text-txt-muted truncate">${escapeHtml(p.config.state || '')}</p>
                        </div>
                        <div class="flex items-center gap-2 pt-2 border-t border-border-subtle">
                          <button data-preset-load-start="${escapeHtml(p.id)}" class="btn-primary text-xs py-1.5 px-3 flex-1">
                            <i data-lucide="play" class="w-3 h-3"></i>
                            Apply & Start
                          </button>
                          <button data-preset-load="${escapeHtml(p.id)}" class="btn-secondary text-xs py-1.5 px-2.5" title="Load into editor">
                            <i data-lucide="download" class="w-3.5 h-3.5"></i>
                          </button>
                        </div>
                      </div>
                    `
                    )
                    .join('')}
                </div>`
          }
        </div>
      </div>
    </div>
  `;

  mountPreview(document.getElementById('dash-preview-mount'), config, rpcStatus);
  refreshIcons(container);

  document.getElementById('dash-start-btn')?.addEventListener('click', () => actions.startPresence());
  document.getElementById('dash-stop-btn')?.addEventListener('click', () => actions.stopPresence());
  document.getElementById('dash-connect-btn')?.addEventListener('click', () => actions.connectDiscord());
  document.getElementById('dash-disconnect-btn')?.addEventListener('click', () => actions.disconnectDiscord());
  document.getElementById('dash-edit-btn')?.addEventListener('click', () => actions.navigate('presence'));
  document.getElementById('dash-goto-presence')?.addEventListener('click', () => actions.navigate('presence'));
  document.getElementById('dash-goto-presets')?.addEventListener('click', () => actions.navigate('presets'));

  container.querySelectorAll('[data-preset-load-start]').forEach((btn) => {
    btn.addEventListener('click', () => actions.applyPreset(btn.dataset.presetLoadStart, true));
  });
  container.querySelectorAll('[data-preset-load]').forEach((btn) => {
    btn.addEventListener('click', () => actions.applyPreset(btn.dataset.presetLoad, false));
  });
}
