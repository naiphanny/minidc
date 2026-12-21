import { ACTIVITY_LABELS, escapeHtml } from '../utils/format.js';
import { refreshIcons } from '../utils/icons.js';

export function renderPresets(container, ctx) {
  const { state, actions } = ctx;
  const presets = state.presets || [];

  container.innerHTML = `
    <div class="max-w-5xl mx-auto space-y-6 page-enter">
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl font-semibold tracking-tight text-txt-primary">Presets</h1>
          <p class="text-sm text-txt-secondary mt-0.5">Save, load, rename, and manage your Rich Presence profiles.</p>
        </div>
        <button id="presets-new-btn" class="btn-primary">
          <i data-lucide="plus" class="w-4 h-4"></i>
          <span>Save Current Config</span>
        </button>
      </div>

      ${
        presets.length === 0
          ? `<div class="card text-center py-16 space-y-3">
              <div class="w-12 h-12 rounded-2xl bg-accent-muted text-accent flex items-center justify-center mx-auto">
                <i data-lucide="bookmark" class="w-6 h-6"></i>
              </div>
              <h2 class="text-base font-semibold text-txt-primary">No saved presets</h2>
              <p class="text-sm text-txt-secondary max-w-md mx-auto">
                Save your current Rich Presence configuration as a preset so you can switch between activities in one click.
              </p>
              <div class="pt-2">
                <button id="presets-empty-create" class="btn-primary text-xs">
                  <i data-lucide="bookmark-plus" class="w-3.5 h-3.5"></i>
                  Save Current Configuration
                </button>
              </div>
            </div>`
          : `<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              ${presets
                .map(
                  (p) => `
                  <div class="card flex flex-col justify-between gap-4 hover:border-border-strong">
                    <div class="space-y-2 min-w-0">
                      <div class="flex items-start justify-between gap-2">
                        <h3 class="text-base font-semibold text-txt-primary truncate">${escapeHtml(p.name)}</h3>
                        <span class="text-[11px] px-2 py-0.5 rounded-full bg-accent-muted text-accent font-medium shrink-0">
                          ${escapeHtml(ACTIVITY_LABELS[p.config.activityType] || 'Playing')}
                        </span>
                      </div>

                      <div class="space-y-1 text-xs">
                        <div class="text-txt-primary truncate">
                          <span class="text-txt-muted">Details:</span> ${escapeHtml(p.config.details || '—')}
                        </div>
                        <div class="text-txt-secondary truncate">
                          <span class="text-txt-muted">State:</span> ${escapeHtml(p.config.state || '—')}
                        </div>
                        <div class="text-txt-muted font-mono text-[11px] truncate">
                          Client ID: ${escapeHtml(p.config.clientId || 'Not set')}
                        </div>
                      </div>
                    </div>

                    <div class="flex items-center gap-2 pt-3 border-t border-border-subtle">
                      <button data-preset-start="${escapeHtml(p.id)}" class="btn-primary text-xs py-1.5 px-3 flex-1">
                        <i data-lucide="play" class="w-3.5 h-3.5"></i>
                        Load & Start
                      </button>
                      <button data-preset-load="${escapeHtml(p.id)}" class="btn-secondary text-xs py-1.5 px-2.5" title="Load into editor">
                        <i data-lucide="download" class="w-3.5 h-3.5"></i>
                      </button>
                      <button data-preset-rename="${escapeHtml(p.id)}" class="btn-secondary text-xs py-1.5 px-2.5" title="Rename preset">
                        <i data-lucide="pencil" class="w-3.5 h-3.5"></i>
                      </button>
                      <button data-preset-delete="${escapeHtml(p.id)}" class="btn-ghost text-xs py-1.5 px-2.5 hover:text-status-error" title="Delete preset">
                        <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                      </button>
                    </div>
                  </div>
                `
                )
                .join('')}
            </div>`
      }
    </div>
  `;

  refreshIcons(container);

  document.getElementById('presets-new-btn')?.addEventListener('click', () => actions.promptSavePreset());
  document.getElementById('presets-empty-create')?.addEventListener('click', () => actions.promptSavePreset());

  container.querySelectorAll('[data-preset-start]').forEach((btn) => {
    btn.addEventListener('click', () => actions.applyPreset(btn.dataset.presetStart, true));
  });
  container.querySelectorAll('[data-preset-load]').forEach((btn) => {
    btn.addEventListener('click', () => actions.applyPreset(btn.dataset.presetLoad, false));
  });
  container.querySelectorAll('[data-preset-rename]').forEach((btn) => {
    btn.addEventListener('click', () => actions.promptRenamePreset(btn.dataset.presetRename));
  });
  container.querySelectorAll('[data-preset-delete]').forEach((btn) => {
    btn.addEventListener('click', () => actions.confirmDeletePreset(btn.dataset.presetDelete));
  });
}
