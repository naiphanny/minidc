import { escapeHtml } from '../utils/format.js';
import { refreshIcons } from '../utils/icons.js';

const TYPE_CONFIG = {
  success: {
    icon: 'check-circle-2',
    border: 'border-status-success/40',
    iconColor: 'text-status-success',
  },
  error: {
    icon: 'alert-circle',
    border: 'border-status-error/40',
    iconColor: 'text-status-error',
  },
  warning: {
    icon: 'alert-triangle',
    border: 'border-status-warning/40',
    iconColor: 'text-status-warning',
  },
  info: {
    icon: 'info',
    border: 'border-accent/40',
    iconColor: 'text-accent',
  },
};

export function showToast(message, type = 'info', duration = 3800) {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const cfg = TYPE_CONFIG[type] || TYPE_CONFIG.info;
  const toast = document.createElement('div');
  toast.className = `pointer-events-auto flex items-start gap-3 px-4 py-3 rounded-xl bg-bg-card border ${cfg.border} shadow-card text-sm text-txt-primary transition-all duration-200 translate-y-2 opacity-0`;

  toast.innerHTML = `
    <i data-lucide="${cfg.icon}" class="w-4 h-4 ${cfg.iconColor} shrink-0 mt-0.5"></i>
    <span class="flex-1 leading-snug text-xs">${escapeHtml(message)}</span>
    <button class="text-txt-muted hover:text-txt-primary transition-colors" aria-label="Dismiss">
      <i data-lucide="x" class="w-3.5 h-3.5"></i>
    </button>
  `;

  container.appendChild(toast);
  refreshIcons(toast);

  requestAnimationFrame(() => {
    toast.classList.remove('translate-y-2', 'opacity-0');
  });

  const dismiss = () => {
    toast.classList.add('translate-y-2', 'opacity-0');
    setTimeout(() => toast.remove(), 200);
  };

  toast.querySelector('button')?.addEventListener('click', dismiss);
  setTimeout(dismiss, duration);
}
