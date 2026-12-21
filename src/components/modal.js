import { escapeHtml } from '../utils/format.js';
import { refreshIcons } from '../utils/icons.js';

export function closeModal() {
  const root = document.getElementById('modal-root');
  if (!root) return;
  root.classList.add('hidden');
  root.innerHTML = '';
}

export function openInputModal({
  title,
  label,
  placeholder = '',
  initialValue = '',
  confirmText = 'Save',
  onConfirm,
}) {
  const root = document.getElementById('modal-root');
  if (!root) return;

  root.innerHTML = `
    <div class="w-full max-w-md bg-bg-card border border-border-strong rounded-2xl p-5 shadow-card page-enter" role="dialog" aria-modal="true">
      <div class="flex items-center justify-between mb-4">
        <h3 class="text-base font-semibold text-txt-primary">${escapeHtml(title)}</h3>
        <button id="modal-close-x" class="text-txt-secondary hover:text-txt-primary p-1 rounded-lg hover:bg-bg-elevated">
          <i data-lucide="x" class="w-4 h-4"></i>
        </button>
      </div>
      <form id="modal-form" class="space-y-4">
        <div>
          <label class="input-label" for="modal-input">${escapeHtml(label)}</label>
          <input
            id="modal-input"
            type="text"
            class="input-field"
            placeholder="${escapeHtml(placeholder)}"
            value="${escapeHtml(initialValue)}"
            maxlength="80"
            required
          />
        </div>
        <div class="flex justify-end gap-2 pt-1">
          <button type="button" id="modal-cancel" class="btn-secondary text-xs px-3.5 py-2">Cancel</button>
          <button type="submit" class="btn-primary text-xs px-4 py-2">${escapeHtml(confirmText)}</button>
        </div>
      </form>
    </div>
  `;

  root.classList.remove('hidden');
  refreshIcons(root);

  const input = document.getElementById('modal-input');
  input?.focus();
  input?.select();

  root.querySelector('#modal-close-x')?.addEventListener('click', closeModal);
  root.querySelector('#modal-cancel')?.addEventListener('click', closeModal);
  root.addEventListener(
    'click',
    (e) => {
      if (e.target === root) closeModal();
    },
    { once: true }
  );

  root.querySelector('#modal-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const val = input?.value?.trim() || '';
    if (!val) return;
    await onConfirm(val);
    closeModal();
  });
}

export function openConfirmModal({
  title,
  message,
  confirmText = 'Confirm',
  danger = false,
  onConfirm,
}) {
  const root = document.getElementById('modal-root');
  if (!root) return;

  root.innerHTML = `
    <div class="w-full max-w-md bg-bg-card border border-border-strong rounded-2xl p-5 shadow-card page-enter" role="dialog" aria-modal="true">
      <div class="flex items-center justify-between mb-3">
        <h3 class="text-base font-semibold text-txt-primary">${escapeHtml(title)}</h3>
        <button id="modal-close-x" class="text-txt-secondary hover:text-txt-primary p-1 rounded-lg hover:bg-bg-elevated">
          <i data-lucide="x" class="w-4 h-4"></i>
        </button>
      </div>
      <p class="text-sm text-txt-secondary leading-relaxed mb-5">${escapeHtml(message)}</p>
      <div class="flex justify-end gap-2">
        <button type="button" id="modal-cancel" class="btn-secondary text-xs px-3.5 py-2">Cancel</button>
        <button type="button" id="modal-confirm" class="${danger ? 'btn-danger' : 'btn-primary'} text-xs px-4 py-2">
          ${escapeHtml(confirmText)}
        </button>
      </div>
    </div>
  `;

  root.classList.remove('hidden');
  refreshIcons(root);

  root.querySelector('#modal-close-x')?.addEventListener('click', closeModal);
  root.querySelector('#modal-cancel')?.addEventListener('click', closeModal);
  root.querySelector('#modal-confirm')?.addEventListener('click', async () => {
    await onConfirm();
    closeModal();
  });
}
