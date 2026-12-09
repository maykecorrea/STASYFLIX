import { initDesktopBackupPortal } from './desktop-backup.js';

document.addEventListener('DOMContentLoaded', () => {
  const yearEl = document.getElementById('year');
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  initDesktopBackupPortal();
});
