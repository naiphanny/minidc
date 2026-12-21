import { createIcons, icons } from 'lucide';

export function refreshIcons(root = document) {
  createIcons({
    icons,
    attrs: {
      'stroke-width': 2,
    },
    nameAttr: 'data-lucide',
    root,
  });
}
