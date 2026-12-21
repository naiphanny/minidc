import {
  ACTIVITY_LABELS,
  escapeHtml,
  formatDuration,
  isHttpUrl,
  parsePreviewTimestamp,
} from '../utils/format.js';
import { refreshIcons } from '../utils/icons.js';

export function renderDiscordPreview(config, rpcStatus) {
  const activityLabel = ACTIVITY_LABELS[Number(config.activityType)] || 'Playing';
  const appName =
    (rpcStatus.clientId === config.clientId && rpcStatus.appName) ||
    (config.clientId ? `Application ${config.clientId.slice(0, 6)}…` : 'Your Application');

  const details = (config.details || '').trim();
  const state = (config.state || '').trim();
  const hasParty =
    config.partySize !== '' &&
    config.partyMax !== '' &&
    Number(config.partySize) > 0 &&
    Number(config.partyMax) > 0;
  const partyText = hasParty ? ` (${config.partySize} of ${config.partyMax})` : '';

  const largeKey = (config.largeImageKey || '').trim();
  const largeText = (config.largeImageText || '').trim();
  const smallKey = (config.smallImageKey || '').trim();
  const smallText = (config.smallImageText || '').trim();

  let largeImageHtml = `
    <div class="w-16 h-16 rounded-xl bg-[#2B2D31] border border-white/10 flex flex-col items-center justify-center text-[#949BA4]" title="${escapeHtml(largeText || 'No large image')}">
      <i data-lucide="image" class="w-6 h-6 opacity-70"></i>
    </div>
  `;

  if (largeKey && isHttpUrl(largeKey)) {
    largeImageHtml = `
      <img
        src="${escapeHtml(largeKey)}"
        alt="${escapeHtml(largeText || 'Large asset')}"
        title="${escapeHtml(largeText)}"
        class="w-16 h-16 rounded-xl object-cover bg-[#2B2D31] border border-white/10"
        onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';"
      />
      <div style="display:none" class="w-16 h-16 rounded-xl bg-[#2B2D31] border border-white/10 flex-col items-center justify-center text-[#949BA4]" title="${escapeHtml(largeText)}">
        <i data-lucide="image-off" class="w-5 h-5 opacity-70"></i>
      </div>
    `;
  } else if (largeKey) {
    largeImageHtml = `
      <div class="w-16 h-16 rounded-xl bg-gradient-to-br from-[#5865F2]/30 to-[#2B2D31] border border-white/10 flex flex-col items-center justify-center p-1 text-center" title="${escapeHtml(largeText || largeKey)}">
        <i data-lucide="sparkles" class="w-5 h-5 text-[#8EA1E1] mb-0.5"></i>
        <span class="text-[9px] text-[#DBDEE1] font-mono truncate w-full px-0.5">${escapeHtml(largeKey)}</span>
      </div>
    `;
  }

  let smallImageHtml = '';
  if (smallKey) {
    if (isHttpUrl(smallKey)) {
      smallImageHtml = `
        <img
          src="${escapeHtml(smallKey)}"
          alt="${escapeHtml(smallText || 'Small asset')}"
          title="${escapeHtml(smallText || smallKey)}"
          class="w-6 h-6 rounded-full object-cover bg-[#1E1F22] ring-2 ring-[#111214] absolute -bottom-1 -right-1"
        />
      `;
    } else {
      smallImageHtml = `
        <div
          title="${escapeHtml(smallText || smallKey)}"
          class="w-6 h-6 rounded-full bg-[#5865F2] ring-2 ring-[#111214] absolute -bottom-1 -right-1 flex items-center justify-center text-white"
        >
          <i data-lucide="zap" class="w-3 h-3"></i>
        </div>
      `;
    }
  }

  const timeLabel = computeElapsedText(config, rpcStatus);

  return `
    <div class="rounded-xl bg-[#111214] border border-white/10 p-4 text-[#DBDEE1] shadow-card">
      <div class="flex items-center justify-between mb-3">
        <span class="text-[11px] font-bold uppercase tracking-wider text-[#B5BAC1]">
          ${escapeHtml(activityLabel)}
        </span>
        <span class="inline-flex items-center gap-1.5 text-[11px] ${rpcStatus.presenceActive ? 'text-[#23A55A]' : 'text-[#949BA4]'}">
          <span class="w-1.5 h-1.5 rounded-full ${rpcStatus.presenceActive ? 'bg-[#23A55A] animate-pulse' : 'bg-[#6D6F78]'}"></span>
          ${rpcStatus.presenceActive ? 'Live on Discord' : 'Preview'}
        </span>
      </div>

      <div class="flex items-start gap-3.5">
        <div class="relative shrink-0">
          ${largeImageHtml}
          ${smallImageHtml}
        </div>

        <div class="min-w-0 flex-1 space-y-0.5">
          <div class="text-sm font-semibold text-white truncate">${escapeHtml(appName)}</div>
          <div class="text-xs text-[#DBDEE1] truncate">${details ? escapeHtml(details) : '<span class="text-[#6D6F78] italic">No details set</span>'}</div>
          <div class="text-xs text-[#B5BAC1] truncate">${state || partyText ? escapeHtml(`${state}${partyText}`) : '<span class="text-[#6D6F78] italic">No state set</span>'}</div>
          ${
            timeLabel
              ? `<div id="preview-elapsed-time" class="text-xs text-[#23A55A] font-medium pt-0.5 flex items-center gap-1">
                  <i data-lucide="clock" class="w-3 h-3"></i>
                  <span>${escapeHtml(timeLabel)}</span>
                </div>`
              : ''
          }
        </div>
      </div>

      ${
        (config.joinSecret || config.matchSecret)
          ? `<div class="mt-3 pt-3 border-t border-white/10 flex gap-2">
              <div class="flex-1 text-center py-1.5 rounded bg-[#2B2D31] text-xs font-medium text-[#DBDEE1]">Ask to Join</div>
            </div>`
          : ''
      }
    </div>
  `;
}

export function computeElapsedText(config, rpcStatus) {
  const startMs = parsePreviewTimestamp(config.startTimestamp);
  const endMs = parsePreviewTimestamp(config.endTimestamp);
  const now = Date.now();

  if (endMs && endMs > now) {
    return `${formatDuration(endMs - now)} left`;
  }

  if (startMs) {
    const diff = Math.max(0, now - startMs);
    return `${formatDuration(diff)} elapsed`;
  }

  if (rpcStatus.presenceActive && rpcStatus.presenceStartedAt) {
    const diff = Math.max(0, now - rpcStatus.presenceStartedAt);
    return `${formatDuration(diff)} elapsed`;
  }

  return '';
}

export function updatePreviewTimerDom(config, rpcStatus) {
  const el = document.getElementById('preview-elapsed-time');
  if (!el) return;
  const text = computeElapsedText(config, rpcStatus);
  const span = el.querySelector('span');
  if (span && text) {
    span.textContent = text;
  }
}

export function mountPreview(container, config, rpcStatus) {
  if (!container) return;
  container.innerHTML = renderDiscordPreview(config, rpcStatus);
  refreshIcons(container);
}
