import { escapeHtml } from '../utils/format.js';
import { refreshIcons } from '../utils/icons.js';

export function renderAbout(container, ctx) {
  const { appVersion, actions } = ctx;

  container.innerHTML = `
    <div class="max-w-2xl mx-auto space-y-6 page-enter">
      <div class="card text-center py-10 px-6 space-y-4">
        <div class="w-16 h-16 rounded-2xl bg-accent flex items-center justify-center mx-auto shadow-glow">
          <i data-lucide="radio" class="w-8 h-8 text-white"></i>
        </div>

        <div>
          <h1 class="text-2xl font-bold tracking-tight text-txt-primary">minidc</h1>
          <span class="inline-block mt-1 px-2.5 py-0.5 rounded-full text-xs font-mono bg-bg-elevated border border-border-subtle text-txt-secondary">
            v${escapeHtml(appVersion)}
          </span>
        </div>

        <p class="text-sm text-txt-secondary max-w-md mx-auto leading-relaxed">
          A modern, lightweight Discord Rich Presence manager built for Windows. Customize your Discord activity status with live preview and instant presets — no code or user tokens required.
        </p>

        <div class="pt-2 flex items-center justify-center gap-3">
          <button id="about-github-btn" class="btn-primary">
            <i data-lucide="github" class="w-4 h-4"></i>
            <span>GitHub Repository</span>
          </button>
          <button id="about-devportal-btn" class="btn-secondary">
            <i data-lucide="external-link" class="w-4 h-4"></i>
            <span>Discord Developer Portal</span>
          </button>
        </div>
      </div>

      <div class="card grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
        <div class="space-y-1">
          <span class="text-xs font-medium uppercase tracking-wider text-txt-muted">Developer</span>
          <p class="text-txt-primary font-medium">minidc Project</p>
          <p class="text-xs text-txt-secondary">Open-source desktop utility</p>
        </div>
        <div class="space-y-1">
          <span class="text-xs font-medium uppercase tracking-wider text-txt-muted">Tech Stack</span>
          <p class="text-txt-primary font-medium">Electron • Vite • Tailwind CSS</p>
          <p class="text-xs text-txt-secondary">Discord RPC IPC Integration</p>
        </div>
      </div>
    </div>
  `;

  refreshIcons(container);

  document.getElementById('about-github-btn')?.addEventListener('click', () => {
    actions.openExternal('https://github.com/minidc/minidc');
  });
  document.getElementById('about-devportal-btn')?.addEventListener('click', () => {
    actions.openExternal('https://discord.com/developers/applications');
  });
}
