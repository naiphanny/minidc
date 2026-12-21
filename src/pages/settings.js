import { escapeHtml } from '../utils/format.js';
import { refreshIcons } from '../utils/icons.js';

function renderToggle(id, checked) {
  return `
    <label class="relative inline-flex items-center cursor-pointer shrink-0">
      <input id="${id}" type="checkbox" class="sr-only peer" ${checked ? 'checked' : ''} />
      <div class="w-10 h-5.5 bg-bg-elevated border border-border-strong rounded-full peer peer-checked:bg-accent peer-checked:border-accent transition-colors after:content-[''] after:absolute after:top-[3px] after:left-[3px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:after:translate-x-[18px]"></div>
    </label>
  `;
}

export function renderSettings(container, ctx) {
  const { state, appVersion, actions } = ctx;
  const s = state.settings;

  container.innerHTML = `
    <div class="max-w-3xl mx-auto space-y-6 page-enter">
      <div>
        <h1 class="text-2xl font-semibold tracking-tight text-txt-primary">Settings</h1>
        <p class="text-sm text-txt-secondary mt-0.5">Customize startup behavior, system tray integration, and appearance.</p>
      </div>

      <!-- Behavior -->
      <section class="card divide-y divide-border-subtle">
        <div class="pb-4 flex items-center justify-between gap-4">
          <div>
            <h2 class="text-sm font-medium text-txt-primary">Launch on startup</h2>
            <p class="text-xs text-txt-secondary mt-0.5">Automatically start minidc when you sign in to Windows.</p>
          </div>
          ${renderToggle('setting-startup', s.launchOnStartup)}
        </div>

        <div class="py-4 flex items-center justify-between gap-4">
          <div>
            <h2 class="text-sm font-medium text-txt-primary">Minimize to system tray</h2>
            <p class="text-xs text-txt-secondary mt-0.5">Keep minidc running in the Windows tray when closing the window.</p>
          </div>
          ${renderToggle('setting-tray', s.minimizeToTray)}
        </div>

        <div class="pt-4 flex items-center justify-between gap-4">
          <div>
            <h2 class="text-sm font-medium text-txt-primary">Start minimized</h2>
            <p class="text-xs text-txt-secondary mt-0.5">Hide the main window on launch for a quiet background start.</p>
          </div>
          ${renderToggle('setting-start-min', s.startMinimized)}
        </div>
      </section>

      <!-- Appearance -->
      <section class="card space-y-4">
        <div>
          <h2 class="text-sm font-medium text-txt-primary">Theme</h2>
          <p class="text-xs text-txt-secondary mt-0.5">Choose your preferred interface theme.</p>
        </div>
        <div class="grid grid-cols-3 gap-3">
          ${[
            { id: 'dark', label: 'Dark', icon: 'moon' },
            { id: 'light', label: 'Light', icon: 'sun' },
            { id: 'system', label: 'System', icon: 'monitor' },
          ]
            .map(
              (t) => `
              <button
                data-theme-opt="${t.id}"
                class="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-sm font-medium transition-all ${
                  s.theme === t.id
                    ? 'bg-accent-muted border-accent text-accent'
                    : 'bg-bg-secondary border-border-subtle text-txt-secondary hover:text-txt-primary hover:border-border-strong'
                }"
              >
                <i data-lucide="${t.icon}" class="w-4 h-4"></i>
                <span>${t.label}</span>
              </button>
            `
            )
            .join('')}
        </div>
      </section>

      <!-- Data & Version -->
      <section class="card flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 class="text-sm font-medium text-txt-primary">Clear saved configurations</h2>
          <p class="text-xs text-txt-secondary mt-0.5">Remove all saved presets, last configuration, and reset preferences.</p>
        </div>
        <button id="setting-clear-btn" class="btn-danger text-xs">
          <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
          Clear All Data
        </button>
      </section>

      <div class="flex items-center justify-between text-xs text-txt-muted px-1">
        <span>minidc Desktop</span>
        <span class="font-mono">Version ${escapeHtml(appVersion)}</span>
      </div>
    </div>
  `;

  refreshIcons(container);

  document.getElementById('setting-startup')?.addEventListener('change', (e) => {
    actions.updateSettings({ launchOnStartup: e.target.checked });
  });
  document.getElementById('setting-tray')?.addEventListener('change', (e) => {
    actions.updateSettings({ minimizeToTray: e.target.checked });
  });
  document.getElementById('setting-start-min')?.addEventListener('change', (e) => {
    actions.updateSettings({ startMinimized: e.target.checked });
  });

  container.querySelectorAll('[data-theme-opt]').forEach((btn) => {
    btn.addEventListener('click', () => {
      actions.updateSettings({ theme: btn.dataset.themeOpt });
    });
  });

  document.getElementById('setting-clear-btn')?.addEventListener('click', () => {
    actions.confirmClearAll();
  });
}
