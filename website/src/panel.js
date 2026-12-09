import {
  onAuthStateChanged,
  signOut,
  EmailAuthProvider,
  reauthenticateWithCredential,
  sendPasswordResetEmail,
} from 'firebase/auth';
import { ref as dbRef, get, update, set, remove } from 'firebase/database';
import {
  ref as storageRef,
  getBlob,
  getDownloadURL,
  listAll,
  getMetadata,
  uploadString,
  uploadBytes,
  deleteObject,
} from 'firebase/storage';
import JSZip from 'jszip';
import { auth, rtdb, storage, hashPinSecret, getFriendlyAuthError } from './firebase.js';

function formatBytes(bytes = 0) {
  if (!bytes || bytes <= 0) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

function getFileCategory(ext = '') {
  const e = String(ext).toLowerCase();
  if (['jpg', 'jpeg', 'png', 'webp', 'gif', 'heic'].includes(e)) return { type: 'image', label: 'Imagem', icon: '🖼️' };
  if (['mp4', 'mov', 'm4v', 'avi', 'mkv'].includes(e)) return { type: 'video', label: 'Vídeo', icon: '🎥' };
  if (['mp3', 'wav', 'm4a', 'aac', 'caf', '3gp'].includes(e)) return { type: 'audio', label: 'Áudio', icon: '🎵' };
  return { type: 'other', label: 'Arquivo', icon: '📄' };
}

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeKey(raw = '') {
  return String(raw || 'item')
    .replace(/[.#$\[\]\/\\]/g, '_')
    .slice(0, 120);
}

function sanitizeAlbum(raw = 'Main') {
  const clean = String(raw || 'Main')
    .trim()
    .replace(/\.\./g, '')
    .replace(/[\/\\:*?"<>|]/g, '-');
  return clean || 'Main';
}

function triggerBlobDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, 1500);
}

async function loadUserRecordAndHashes(uid) {
  let rtdbUser = null;
  let hashes = null;

  try {
    const snap = await get(dbRef(rtdb, `users/${uid}`));
    if (snap.exists()) {
      rtdbUser = snap.val();
      if (rtdbUser?.securityHashes?.user_pin_hash) {
        hashes = { ...rtdbUser.securityHashes };
      } else if (rtdbUser?.preferences?.user_pin) {
        hashes = {
          user_pin_hash: await hashPinSecret(String(rtdbUser.preferences.user_pin), uid),
        };
        if (rtdbUser?.preferences?.fake_pin) {
          hashes.fake_pin_hash = await hashPinSecret(String(rtdbUser.preferences.fake_pin), uid);
        }
      }
    }
  } catch {}

  if (!hashes) {
    try {
      const secRef = storageRef(storage, `vault_backups/${uid}/.vault_security.json`);
      const blob = await getBlob(secRef);
      const parsed = JSON.parse(await blob.text());
      if (parsed?.securityHashes?.user_pin_hash) {
        hashes = { ...parsed.securityHashes };
      }
    } catch {}
  }

  if (!hashes) {
    try {
      const localHash = localStorage.getItem(`stashflix_pin_hash_${uid}`);
      if (localHash) hashes = { user_pin_hash: localHash };
    } catch {}
  }

  return { rtdbUser, hashes };
}

async function persistSecurityHashes(user, hashes) {
  const updatedAt = new Date().toISOString();
  if (hashes?.user_pin_hash) {
    try {
      localStorage.setItem(`stashflix_pin_hash_${user.uid}`, hashes.user_pin_hash);
    } catch {}
  }

  try {
    await update(dbRef(rtdb, `users/${user.uid}`), {
      email: user.email || null,
      updatedAt,
      securityHashes: hashes,
    });
    await remove(dbRef(rtdb, `users/${user.uid}/preferences/user_pin`)).catch(() => {});
  } catch (e) {
    console.warn('RTDB securityHashes save warning:', e);
  }

  try {
    const secRef = storageRef(storage, `vault_backups/${user.uid}/.vault_security.json`);
    await uploadString(
      secRef,
      JSON.stringify({ version: 2, updatedAt, securityHashes: hashes }),
      'raw',
      { contentType: 'application/json' }
    );
  } catch (e) {
    console.warn('Storage securityHashes save warning:', e);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const bootScreen = document.getElementById('boot-screen');
  const pinOverlay = document.getElementById('pin-overlay');
  const appShell = document.getElementById('app-shell');

  // PIN Overlay refs
  const pinUserEmailEl = document.getElementById('pin-user-email');
  const pinSignoutBtn = document.getElementById('pin-signout-btn');
  const pinStatusIcon = document.getElementById('pin-status-icon');
  const pinTitle = document.getElementById('pin-screen-title');
  const pinSubtitle = document.getElementById('pin-screen-subtitle');
  const pinDotsContainer = document.getElementById('pin-dots-container');
  const pinDots = Array.from(document.querySelectorAll('#pin-dots-container .pin-dot'));
  const pinFeedback = document.getElementById('pin-feedback');
  const pinKeypad = document.getElementById('pin-keypad');
  const pinKbdHint = document.getElementById('pin-kbd-hint');
  const openForgotPinBtn = document.getElementById('open-forgot-pin-btn');
  const forgotPinPanel = document.getElementById('forgot-pin-panel');
  const recoverPinPwd = document.getElementById('recover-pin-pwd');
  const recoverPinNew = document.getElementById('recover-pin-new');
  const cancelRecoverPinBtn = document.getElementById('cancel-recover-pin-btn');
  const confirmRecoverPinBtn = document.getElementById('confirm-recover-pin-btn');
  const sendResetFromPinBtn = document.getElementById('send-reset-from-pin-btn');

  // Sidebar & Navigation refs
  const sidebar = document.getElementById('app-sidebar');
  const sidebarBackdrop = document.getElementById('sidebar-backdrop');
  const openSidebarBtn = document.getElementById('open-sidebar-btn');
  const closeSidebarBtn = document.getElementById('close-sidebar-btn');
  const sidebarAvatar = document.getElementById('sidebar-avatar');
  const sidebarEmail = document.getElementById('sidebar-email');
  const sidebarPlanBadge = document.getElementById('sidebar-plan-badge');
  const navVaultCount = document.getElementById('nav-vault-count');
  const navItems = Array.from(document.querySelectorAll('.sidebar-nav .nav-item'));
  const sidebarLockBtn = document.getElementById('sidebar-lock-btn');
  const sidebarLogoutBtn = document.getElementById('sidebar-logout-btn');

  // Topbar & Global UI
  const topbarTitle = document.getElementById('topbar-title');
  const topbarSubtitle = document.getElementById('topbar-subtitle');
  const vaultStatusChip = document.getElementById('vault-status-chip');
  const topbarRefreshBtn = document.getElementById('topbar-refresh-btn');
  const topbarZipBtn = document.getElementById('topbar-zip-btn');
  const globalToast = document.getElementById('global-toast');
  const progressBox = document.getElementById('panel-progress-box');
  const progressText = document.getElementById('panel-progress-text');
  const progressPct = document.getElementById('panel-progress-pct');
  const progressFill = document.getElementById('panel-progress-fill');

  // Sections
  const sections = {
    overview: document.getElementById('section-overview'),
    vault: document.getElementById('section-vault'),
    backup: document.getElementById('section-backup'),
    security: document.getElementById('section-security'),
    account: document.getElementById('section-account'),
  };

  const sectionMeta = {
    overview: ['Visão Geral', 'Resumo do cofre em nuvem e ações rápidas'],
    vault: ['Meu Cofre', 'Explore, visualize, envie e baixe seus arquivos sincronizados'],
    backup: ['Backup Desktop (.ZIP)', 'Exporte todo o conteúdo do celular organizado por pastas'],
    security: ['Segurança & PIN', 'Gerencie seu PIN de 4 dígitos, PIN Falso e senha da conta'],
    account: ['Minha Conta', 'Informações da conta, plano e sincronização multi-dispositivo'],
  };

  // Overview refs
  const kpiFiles = document.getElementById('kpi-files');
  const kpiAlbums = document.getElementById('kpi-albums');
  const kpiSize = document.getElementById('kpi-size');
  const overviewRecentList = document.getElementById('overview-recent-list');
  const overviewDownloadZipBtn = document.getElementById('overview-download-zip-btn');
  const overviewGotoVaultBtn = document.getElementById('overview-goto-vault-btn');
  const overviewSeeAllBtn = document.getElementById('overview-see-all-btn');

  // Vault refs
  const uploadAlbumNameInput = document.getElementById('upload-album-name');
  const webUploadInput = document.getElementById('web-upload-input');
  const vaultAlbumChips = document.getElementById('vault-album-chips');
  const vaultSearchInput = document.getElementById('vault-search-input');
  const vaultFilesList = document.getElementById('vault-files-list');

  // Backup refs
  const backupAlbumSelect = document.getElementById('backup-album-select');
  const backupExportZipBtn = document.getElementById('backup-export-zip-btn');
  const backupGuideEmail = document.getElementById('backup-guide-email');
  const goServerUrlInput = document.getElementById('go-server-url');
  const goServerZipBtn = document.getElementById('go-server-zip-btn');

  // Security refs
  const changePinForm = document.getElementById('change-pin-form');
  const secAccountPwd = document.getElementById('sec-account-pwd');
  const secNewPin = document.getElementById('sec-new-pin');
  const secConfirmPin = document.getElementById('sec-confirm-pin');
  const fakePinForm = document.getElementById('fake-pin-form');
  const secFakePin = document.getElementById('sec-fake-pin');
  const removeFakePinBtn = document.getElementById('remove-fake-pin-btn');
  const secSendResetBtn = document.getElementById('sec-send-reset-btn');

  // Account refs
  const accEmail = document.getElementById('acc-email');
  const accUid = document.getElementById('acc-uid');
  const accPlan = document.getElementById('acc-plan');
  const accDevice = document.getElementById('acc-device');

  // Preview Modal
  const previewModal = document.getElementById('media-preview-modal');
  const previewTitle = document.getElementById('preview-title');
  const previewBody = document.getElementById('preview-body');
  const previewCloseBtn = document.getElementById('preview-close-btn');

  // State
  let currentUser = null;
  let rtdbUserData = null;
  let securityHashes = null;
  let pinMode = 'unlock'; // 'unlock' | 'setup' | 'confirm'
  let pinBuffer = '';
  let firstSetupPin = '';
  let pinBusy = false;
  let isFakeVault = false;

  let allFiles = [];
  let selectedAlbum = 'ALL';
  let isBusyZip = false;
  let activePreviewUrl = null;
  let toastTimer = null;

  function showToast(msg, type = 'info') {
    if (!globalToast) return;
    globalToast.textContent = msg;
    globalToast.className = `global-toast ${type}`;
    globalToast.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      globalToast.hidden = true;
    }, 5500);
  }

  function setProgress(visible, text = '', pct = 0) {
    if (!progressBox) return;
    progressBox.hidden = !visible;
    if (progressText) progressText.textContent = text;
    if (progressPct) progressPct.textContent = `${Math.round(pct)}%`;
    if (progressFill) progressFill.style.width = `${Math.max(4, Math.min(100, pct))}%`;
  }

  function closeMobileSidebar() {
    sidebar?.classList.remove('open');
    if (sidebarBackdrop) sidebarBackdrop.hidden = true;
  }

  openSidebarBtn?.addEventListener('click', () => {
    sidebar?.classList.add('open');
    if (sidebarBackdrop) sidebarBackdrop.hidden = false;
  });
  closeSidebarBtn?.addEventListener('click', closeMobileSidebar);
  sidebarBackdrop?.addEventListener('click', closeMobileSidebar);

  function navigateSection(name) {
    Object.entries(sections).forEach(([key, el]) => {
      if (el) el.hidden = key !== name;
    });
    navItems.forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-section') === name);
    });
    const [title, sub] = sectionMeta[name] || ['Painel', ''];
    if (topbarTitle) topbarTitle.textContent = title;
    if (topbarSubtitle) topbarSubtitle.textContent = sub;
    closeMobileSidebar();
  }

  navItems.forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-section');
      if (target) navigateSection(target);
    });
  });

  overviewGotoVaultBtn?.addEventListener('click', () => navigateSection('vault'));
  overviewSeeAllBtn?.addEventListener('click', () => navigateSection('vault'));

  // =========================================================
  // PIN LOCK SCREEN (DESAPARECE COMPLETAMENTE AO DESBLOQUEAR)
  // =========================================================
  function showPinAlert(msg, type = 'error') {
    if (!pinFeedback) return;
    if (!msg) {
      pinFeedback.hidden = true;
      return;
    }
    pinFeedback.textContent = msg;
    pinFeedback.className = `alert-box ${type}`;
    pinFeedback.hidden = false;
  }

  function renderPinDots(isError = false) {
    pinDots.forEach((dot, idx) => {
      dot.classList.toggle('filled', idx < pinBuffer.length);
      dot.classList.toggle('error', isError);
    });
  }

  function triggerPinShake() {
    if (!pinDotsContainer) return;
    pinDotsContainer.classList.remove('shake');
    void pinDotsContainer.offsetWidth;
    pinDotsContainer.classList.add('shake');
  }

  function openPinLock(mode) {
    pinMode = mode;
    pinBuffer = '';
    pinBusy = false;
    if (mode !== 'confirm') firstSetupPin = '';
    showPinAlert('');

    if (forgotPinPanel) forgotPinPanel.hidden = true;
    if (pinKeypad) pinKeypad.hidden = false;
    if (pinDotsContainer) pinDotsContainer.hidden = false;
    if (pinKbdHint) pinKbdHint.hidden = false;
    if (pinStatusIcon) pinStatusIcon.textContent = mode === 'unlock' ? '🔒' : '🛡️';
    pinTitle?.classList.remove('success');

    if (mode === 'unlock') {
      if (pinTitle) pinTitle.textContent = 'SISTEMA TRANCADO';
      if (pinSubtitle) pinSubtitle.textContent = 'Digite seu PIN de 4 dígitos para abrir o painel';
      if (openForgotPinBtn) openForgotPinBtn.hidden = false;
    } else if (mode === 'setup') {
      if (pinTitle) pinTitle.textContent = 'CADASTRAR PIN';
      if (pinSubtitle) pinSubtitle.textContent = 'Crie um PIN de 4 dígitos (sincronizado com o celular)';
      if (openForgotPinBtn) openForgotPinBtn.hidden = true;
    } else if (mode === 'confirm') {
      if (pinTitle) pinTitle.textContent = 'CONFIRMAR PIN';
      if (pinSubtitle) pinSubtitle.textContent = 'Digite o mesmo PIN novamente para confirmar';
      if (openForgotPinBtn) openForgotPinBtn.hidden = true;
    }

    renderPinDots(false);
    pinOverlay?.classList.remove('unlocking');
    if (appShell) appShell.hidden = true;
    if (pinOverlay) pinOverlay.hidden = false;
  }

  async function completeUnlockAndOpenDashboard(fakeMode = false) {
    isFakeVault = fakeMode;
    pinBusy = true;

    // Feedback visual claro de SUCESSO antes de sumir com a tela de PIN
    if (pinStatusIcon) pinStatusIcon.textContent = '🔓';
    if (pinTitle) {
      pinTitle.textContent = 'ACESSO LIBERADO';
      pinTitle.classList.add('success');
    }
    if (pinSubtitle) pinSubtitle.textContent = 'Abrindo seu Painel StashFlix...';
    showPinAlert('PIN verificado com sucesso!', 'success');

    try {
      sessionStorage.setItem(`stashflix_panel_unlocked_${currentUser.uid}`, fakeMode ? 'fake' : 'real');
    } catch {}

    setTimeout(async () => {
      pinOverlay?.classList.add('unlocking');
      setTimeout(() => {
        if (pinOverlay) pinOverlay.hidden = true;
        pinOverlay?.classList.remove('unlocking');
        if (appShell) appShell.hidden = false;
        pinBusy = false;
        populateDashboardShell();
        if (fakeMode) {
          allFiles = [];
          renderAllDashboardViews();
        } else {
          loadCloudFiles();
        }
      }, 260);
    }, 320);
  }

  async function evaluatePin(enteredPin) {
    if (!currentUser || pinBusy) return;
    pinBusy = true;

    try {
      if (pinMode === 'setup') {
        firstSetupPin = enteredPin;
        pinBusy = false;
        openPinLock('confirm');
        return;
      }

      if (pinMode === 'confirm') {
        if (enteredPin !== firstSetupPin) {
          renderPinDots(true);
          triggerPinShake();
          showPinAlert('Os PINs não coincidem. Crie novamente.', 'error');
          setTimeout(() => {
            pinBusy = false;
            openPinLock('setup');
          }, 650);
          return;
        }

        showPinAlert('Salvando PIN encriptado na sua conta...', 'info');
        const newHash = await hashPinSecret(enteredPin, currentUser.uid);
        securityHashes = { ...(securityHashes || {}), user_pin_hash: newHash };
        await persistSecurityHashes(currentUser, securityHashes);
        await completeUnlockAndOpenDashboard(false);
        return;
      }

      // Modo unlock
      const candidateHash = await hashPinSecret(enteredPin, currentUser.uid);
      if (securityHashes?.user_pin_hash && candidateHash === securityHashes.user_pin_hash) {
        await completeUnlockAndOpenDashboard(false);
      } else if (securityHashes?.fake_pin_hash && candidateHash === securityHashes.fake_pin_hash) {
        await completeUnlockAndOpenDashboard(true);
      } else {
        renderPinDots(true);
        triggerPinShake();
        showPinAlert('PIN incorreto. Tente novamente.', 'error');
        setTimeout(() => {
          pinBuffer = '';
          pinBusy = false;
          renderPinDots(false);
        }, 520);
      }
    } catch (err) {
      pinBusy = false;
      pinBuffer = '';
      renderPinDots(false);
      showPinAlert(`Erro ao validar PIN: ${err?.message || 'tente novamente'}`, 'error');
    }
  }

  function pushPinDigit(digit) {
    if (pinBusy || pinBuffer.length >= 4) return;
    showPinAlert('');
    pinBuffer += digit;
    renderPinDots(false);
    if (pinBuffer.length === 4) {
      evaluatePin(pinBuffer);
    }
  }

  function popPinDigit() {
    if (pinBusy || pinBuffer.length === 0) return;
    pinBuffer = pinBuffer.slice(0, -1);
    renderPinDots(false);
  }

  pinKeypad?.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-pin-key]');
    if (!btn) return;
    const key = btn.getAttribute('data-pin-key');
    if (key === 'del') popPinDigit();
    else if (key && /^\d$/.test(key)) pushPinDigit(key);
  });

  document.addEventListener('keydown', (e) => {
    if (!pinOverlay || pinOverlay.hidden) return;
    if (forgotPinPanel && !forgotPinPanel.hidden) return;
    const tag = (document.activeElement?.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea') return;
    if (/^\d$/.test(e.key)) {
      e.preventDefault();
      pushPinDigit(e.key);
    } else if (e.key === 'Backspace') {
      e.preventDefault();
      popPinDigit();
    }
  });

  // Esqueci o PIN (view exclusiva, nunca empilha com teclado)
  openForgotPinBtn?.addEventListener('click', () => {
    if (pinKeypad) pinKeypad.hidden = true;
    if (pinDotsContainer) pinDotsContainer.hidden = true;
    if (pinKbdHint) pinKbdHint.hidden = true;
    if (openForgotPinBtn) openForgotPinBtn.hidden = true;
    if (forgotPinPanel) forgotPinPanel.hidden = false;
    if (recoverPinPwd) recoverPinPwd.value = '';
    if (recoverPinNew) recoverPinNew.value = '';
    recoverPinPwd?.focus();
  });

  cancelRecoverPinBtn?.addEventListener('click', () => {
    if (forgotPinPanel) forgotPinPanel.hidden = true;
    if (pinKeypad) pinKeypad.hidden = false;
    if (pinDotsContainer) pinDotsContainer.hidden = false;
    if (pinKbdHint) pinKbdHint.hidden = false;
    if (openForgotPinBtn) openForgotPinBtn.hidden = false;
  });

  confirmRecoverPinBtn?.addEventListener('click', async () => {
    if (!currentUser?.email) return;
    const pwd = recoverPinPwd?.value || '';
    const newPin = (recoverPinNew?.value || '').replace(/\D/g, '').slice(0, 4);

    if (!pwd) return showPinAlert('Digite a senha da sua conta.', 'error');
    if (!/^\d{4}$/.test(newPin)) return showPinAlert('O novo PIN precisa ter 4 dígitos numéricos.', 'error');

    confirmRecoverPinBtn.disabled = true;
    confirmRecoverPinBtn.textContent = 'Verificando...';
    try {
      const cred = EmailAuthProvider.credential(currentUser.email, pwd);
      await reauthenticateWithCredential(currentUser, cred);
      const newHash = await hashPinSecret(newPin, currentUser.uid);
      securityHashes = { ...(securityHashes || {}), user_pin_hash: newHash };
      await persistSecurityHashes(currentUser, securityHashes);
      await completeUnlockAndOpenDashboard(false);
    } catch (err) {
      showPinAlert(getFriendlyAuthError(err), 'error');
    } finally {
      confirmRecoverPinBtn.disabled = false;
      confirmRecoverPinBtn.textContent = 'Redefinir PIN';
    }
  });

  sendResetFromPinBtn?.addEventListener('click', async () => {
    if (!currentUser?.email) return;
    sendResetFromPinBtn.disabled = true;
    try {
      await sendPasswordResetEmail(auth, currentUser.email);
      showPinAlert(`Link de redefinição enviado para ${currentUser.email}.`, 'success');
    } catch (err) {
      showPinAlert(getFriendlyAuthError(err), 'error');
    } finally {
      sendResetFromPinBtn.disabled = false;
    }
  });

  // Trancar e Sair
  sidebarLockBtn?.addEventListener('click', () => {
    if (currentUser) {
      try {
        sessionStorage.removeItem(`stashflix_panel_unlocked_${currentUser.uid}`);
      } catch {}
    }
    closeMobileSidebar();
    openPinLock('unlock');
  });

  const handleLogout = async () => {
    if (currentUser) {
      try {
        sessionStorage.removeItem(`stashflix_panel_unlocked_${currentUser.uid}`);
      } catch {}
    }
    await signOut(auth);
    window.location.href = '/index.html';
  };

  sidebarLogoutBtn?.addEventListener('click', handleLogout);
  pinSignoutBtn?.addEventListener('click', handleLogout);

  // =========================================================
  // DASHBOARD DATA & RENDERING
  // =========================================================
  function populateDashboardShell() {
    if (!currentUser) return;
    const email = currentUser.email || currentUser.uid;
    const initials = email.slice(0, 2).toUpperCase();
    const rawPlan = String(rtdbUserData?.planTier || rtdbUserData?.preferences?.user_plan || 'free').toLowerCase();
    const planLabel = rawPlan === 'premium' || rawPlan === 'pro' ? 'PRO VIP' : rawPlan === 'trial' ? 'TRIAL' : 'FREE';

    if (sidebarAvatar) sidebarAvatar.textContent = initials;
    if (sidebarEmail) sidebarEmail.textContent = email;
    if (sidebarPlanBadge) {
      sidebarPlanBadge.textContent = planLabel;
      sidebarPlanBadge.classList.toggle('pro', planLabel === 'PRO VIP');
    }
    if (vaultStatusChip) {
      vaultStatusChip.textContent = isFakeVault ? '● COFRE ALTERNATIVO' : '● COFRE DESBLOQUEADO';
    }
    if (backupGuideEmail) backupGuideEmail.textContent = email;
    if (accEmail) accEmail.textContent = email;
    if (accUid) accUid.textContent = currentUser.uid;
    if (accPlan) accPlan.textContent = planLabel;
    if (accDevice) accDevice.textContent = rtdbUserData?.device_id || 'Web Desktop';
  }

  async function fetchFileBlob(file) {
    if (file.storagePath) {
      try {
        return await getBlob(storageRef(storage, file.storagePath));
      } catch {}
    }
    let url = file.downloadUrl;
    if (!url && file.storagePath) {
      url = await getDownloadURL(storageRef(storage, file.storagePath));
    }
    if (!url) throw new Error('URL indisponível');
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.blob();
  }

  function normalizeRtdbFile(key, val) {
    if (!val || typeof val !== 'object') return null;
    const downloadUrl = val.downloadUrl || val.url || val.fileUrl || '';
    const storagePath = val.storagePath || val.path || '';
    if (!downloadUrl && !storagePath && !val.fileName && !val.originalName) return null;
    const fileName = val.fileName || val.name || `${key}.${val.extension || 'jpg'}`;
    const ext = val.extension || (fileName.includes('.') ? fileName.split('.').pop().toLowerCase() : 'jpg') || 'jpg';
    return {
      id: val.id || key,
      fileName,
      originalName: val.originalName || val.name || fileName,
      album: val.album || 'Main',
      extension: ext,
      size: Number(val.size) || 0,
      storagePath,
      downloadUrl,
      uploadedAt: val.uploadedAt || val.syncedAt || val.createdAt || new Date().toISOString(),
    };
  }

  async function loadStorageFallback(uid) {
    const list = [];
    const rootRef = storageRef(storage, `vault_backups/${uid}`);
    const rootList = await listAll(rootRef);

    const readItem = async (itemRef, album) => {
      if (itemRef.name.startsWith('.')) return;
      try {
        const [meta, downloadUrl] = await Promise.all([getMetadata(itemRef), getDownloadURL(itemRef)]);
        const fileName = itemRef.name;
        const ext = fileName.includes('.') ? fileName.split('.').pop().toLowerCase() : 'bin';
        const id = fileName.replace(new RegExp(`\\.${ext}$`, 'i'), '');
        list.push({
          id,
          fileName,
          originalName: meta.customMetadata?.originalName || fileName,
          album: meta.customMetadata?.album || album,
          extension: ext,
          size: Number(meta.size) || 0,
          storagePath: itemRef.fullPath,
          downloadUrl,
          uploadedAt: meta.timeCreated || new Date().toISOString(),
        });
      } catch {}
    };

    for (const folder of rootList.prefixes) {
      const sub = await listAll(folder);
      for (const item of sub.items) await readItem(item, folder.name);
    }
    for (const item of rootList.items) await readItem(item, 'Main');
    list.sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime());
    return list;
  }

  async function loadCloudFiles() {
    if (!currentUser || isFakeVault) return;
    let records = [];
    try {
      const snap = await get(dbRef(rtdb, `users/${currentUser.uid}/vault_files`));
      if (snap.exists()) {
        const raw = snap.val();
        if (raw?.main && typeof raw.main === 'object') {
          for (const [k, v] of Object.entries(raw.main)) {
            const item = normalizeRtdbFile(k, v);
            if (item) records.push(item);
          }
        }
        for (const [k, v] of Object.entries(raw || {})) {
          if (k === 'main' || k === 'decoy') continue;
          const item = normalizeRtdbFile(k, v);
          if (item && !records.some((x) => x.id === item.id)) records.push(item);
        }
        records.sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime());
      }
    } catch {}

    if (records.length === 0) {
      try {
        records = await loadStorageFallback(currentUser.uid);
      } catch {}
    }

    allFiles = records;
    renderAllDashboardViews();
  }

  function buildFileRowHtml(file) {
    const cat = getFileCategory(file.extension);
    const dateStr = file.uploadedAt
      ? new Date(file.uploadedAt).toLocaleDateString('pt-BR', {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        })
      : 'Sincronizado';
    return `
      <div class="file-row">
        <div class="file-row-left">
          <div class="file-icon-box">${cat.icon}</div>
          <div class="file-meta">
            <div class="file-name" title="${escapeHtml(file.originalName)}">${escapeHtml(file.originalName)}</div>
            <div class="file-sub">
              <span class="album-tag">${escapeHtml(file.album)}</span>
              <span>${cat.label} • ${formatBytes(file.size)} • ${dateStr}</span>
            </div>
          </div>
        </div>
        <div class="file-row-actions">
          ${cat.type !== 'other' ? `<button type="button" class="btn-secondary small" data-action="preview" data-id="${escapeHtml(file.id)}">Abrir</button>` : ''}
          <button type="button" class="btn-cyan small" data-action="download" data-id="${escapeHtml(file.id)}">Baixar</button>
          <button type="button" class="btn-ghost-danger small" data-action="delete" data-id="${escapeHtml(file.id)}">✕</button>
        </div>
      </div>
    `;
  }

  function bindFileRowActions(container) {
    if (!container) return;
    container.querySelectorAll('button[data-action]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const action = btn.getAttribute('data-action');
        const id = btn.getAttribute('data-id');
        const target = allFiles.find((f) => f.id === id);
        if (!target) return;

        if (action === 'preview') {
          btn.disabled = true;
          try {
            const blob = await fetchFileBlob(target);
            if (activePreviewUrl) URL.revokeObjectURL(activePreviewUrl);
            activePreviewUrl = URL.createObjectURL(blob);
            const cat = getFileCategory(target.extension);
            if (previewTitle) previewTitle.textContent = target.originalName;
            if (previewBody) {
              if (cat.type === 'image') {
                previewBody.innerHTML = `<img src="${activePreviewUrl}" class="preview-media" alt="Preview" />`;
              } else if (cat.type === 'video') {
                previewBody.innerHTML = `<video src="${activePreviewUrl}" controls autoplay class="preview-media"></video>`;
              } else if (cat.type === 'audio') {
                previewBody.innerHTML = `<audio src="${activePreviewUrl}" controls autoplay style="width:100%"></audio>`;
              }
            }
            if (previewModal) previewModal.hidden = false;
          } catch (err) {
            showToast(`Erro ao abrir mídia: ${err.message}`, 'error');
          } finally {
            btn.disabled = false;
          }
        } else if (action === 'download') {
          btn.disabled = true;
          try {
            const blob = await fetchFileBlob(target);
            triggerBlobDownload(blob, target.originalName || target.fileName);
          } catch (err) {
            showToast(`Erro ao baixar arquivo: ${err.message}`, 'error');
          } finally {
            btn.disabled = false;
          }
        } else if (action === 'delete') {
          if (!confirm(`Remover "${target.originalName}" permanentemente da nuvem?`)) return;
          btn.disabled = true;
          try {
            if (target.storagePath) {
              await deleteObject(storageRef(storage, target.storagePath)).catch(() => {});
            }
            const safeId = sanitizeKey(target.id);
            await remove(dbRef(rtdb, `users/${currentUser.uid}/vault_files/main/${safeId}`)).catch(() => {});
            await remove(dbRef(rtdb, `users/${currentUser.uid}/vault_files/${safeId}`)).catch(() => {});
            allFiles = allFiles.filter((f) => f.id !== target.id);
            renderAllDashboardViews();
            showToast(`"${target.originalName}" removido da nuvem.`, 'success');
          } catch (err) {
            showToast(`Erro ao excluir: ${err.message}`, 'error');
          }
        }
      });
    });
  }

  function renderAllDashboardViews() {
    const totalBytes = allFiles.reduce((acc, f) => acc + (Number(f.size) || 0), 0);
    const albums = Array.from(new Set(allFiles.map((f) => f.album || 'Main'))).sort();

    if (kpiFiles) kpiFiles.textContent = String(allFiles.length);
    if (kpiAlbums) kpiAlbums.textContent = String(albums.length);
    if (kpiSize) kpiSize.textContent = formatBytes(totalBytes);
    if (navVaultCount) navVaultCount.textContent = String(allFiles.length);

    // Recent files in Overview
    if (overviewRecentList) {
      const recent = allFiles.slice(0, 6);
      overviewRecentList.innerHTML = recent.length
        ? recent.map(buildFileRowHtml).join('')
        : `<div class="empty-box"><div style="font-size:2rem">☁️</div><h4>Nenhum arquivo na nuvem ainda</h4><p>Sincronize no celular (Cofre → Na Nuvem) ou envie arquivos do computador na aba Meu Cofre.</p></div>`;
      bindFileRowActions(overviewRecentList);
    }

    // Album Chips in Vault
    if (vaultAlbumChips) {
      vaultAlbumChips.innerHTML = [
        `<button type="button" class="album-chip ${selectedAlbum === 'ALL' ? 'active' : ''}" data-album="ALL">Todos (${allFiles.length})</button>`,
        ...albums.map((a) => {
          const count = allFiles.filter((f) => (f.album || 'Main') === a).length;
          return `<button type="button" class="album-chip ${selectedAlbum === a ? 'active' : ''}" data-album="${escapeHtml(a)}">${escapeHtml(a)} (${count})</button>`;
        }),
      ].join('');

      vaultAlbumChips.querySelectorAll('.album-chip').forEach((chip) => {
        chip.addEventListener('click', () => {
          selectedAlbum = chip.getAttribute('data-album') || 'ALL';
          renderAllDashboardViews();
        });
      });
    }

    // Filtered Vault List
    if (vaultFilesList) {
      const q = (vaultSearchInput?.value || '').trim().toLowerCase();
      const filtered = allFiles.filter((f) => {
        const albumOk = selectedAlbum === 'ALL' || (f.album || 'Main') === selectedAlbum;
        const textOk = !q || `${f.originalName} ${f.album}`.toLowerCase().includes(q);
        return albumOk && textOk;
      });

      vaultFilesList.innerHTML = filtered.length
        ? filtered.map(buildFileRowHtml).join('')
        : `<div class="empty-box"><h4>Nenhum arquivo encontrado</h4><p>Tente outro filtro ou envie novos arquivos acima.</p></div>`;
      bindFileRowActions(vaultFilesList);
    }

    // Album Select in Backup Center
    if (backupAlbumSelect) {
      const prev = backupAlbumSelect.value || 'ALL';
      backupAlbumSelect.innerHTML = [
        `<option value="ALL">Todos os álbuns (${allFiles.length} arquivos)</option>`,
        ...albums.map((a) => {
          const c = allFiles.filter((f) => (f.album || 'Main') === a).length;
          return `<option value="${escapeHtml(a)}">${escapeHtml(a)} (${c} arquivos)</option>`;
        }),
      ].join('');
      if (albums.includes(prev)) backupAlbumSelect.value = prev;
    }
  }

  vaultSearchInput?.addEventListener('input', renderAllDashboardViews);
  topbarRefreshBtn?.addEventListener('click', async () => {
    await loadCloudFiles();
    showToast('Catálogo da nuvem atualizado.', 'info');
  });

  // Upload direto do PC para Firebase Storage + Realtime Database
  webUploadInput?.addEventListener('change', async () => {
    const files = Array.from(webUploadInput.files || []);
    if (!files.length || !currentUser || isFakeVault) return;

    const album = sanitizeAlbum(uploadAlbumNameInput?.value || 'Main');
    setProgress(true, `Enviando ${files.length} arquivo(s) para "${album}"...`, 5);

    let okCount = 0;
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const pct = Math.round(((i + 1) / files.length) * 100);
      setProgress(true, `Enviando (${i + 1}/${files.length}): ${file.name}`, pct);

      try {
        const ext = file.name.includes('.') ? file.name.split('.').pop().toLowerCase() : 'bin';
        const id = sanitizeKey(`web_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`);
        const storagePath = `vault_backups/${currentUser.uid}/${album}/${id}.${ext}`;
        const sRef = storageRef(storage, storagePath);

        await uploadBytes(sRef, file, {
          contentType: file.type || 'application/octet-stream',
          customMetadata: {
            uid: currentUser.uid,
            album,
            originalName: file.name,
          },
        });
        const downloadUrl = await getDownloadURL(sRef);

        await set(dbRef(rtdb, `users/${currentUser.uid}/vault_files/main/${id}`), {
          id,
          fileName: `${id}.${ext}`,
          originalName: file.name,
          album,
          extension: ext,
          mimeType: file.type || 'application/octet-stream',
          size: file.size,
          storagePath,
          downloadUrl,
          deviceId: 'web_desktop',
          uploadedAt: new Date().toISOString(),
        });
        okCount++;
      } catch (err) {
        showToast(`Erro ao enviar "${file.name}": ${err.message}`, 'error');
      }
    }

    webUploadInput.value = '';
    setProgress(false);
    await loadCloudFiles();
    if (okCount > 0) {
      showToast(`${okCount} arquivo(s) enviados para a nuvem no álbum "${album}"!`, 'success');
    }
  });

  // Download Completo .ZIP
  async function runZipExport(albumFilter = 'ALL') {
    if (isBusyZip) return;
    const targets =
      albumFilter === 'ALL' ? allFiles : allFiles.filter((f) => (f.album || 'Main') === albumFilter);

    if (targets.length === 0) {
      showToast('Não há arquivos na nuvem para exportar no momento.', 'info');
      return;
    }

    isBusyZip = true;
    setProgress(true, `Preparando backup de ${targets.length} arquivos...`, 3);

    try {
      const zip = new JSZip();
      const used = new Map();
      let ok = 0;

      for (let i = 0; i < targets.length; i++) {
        const item = targets[i];
        setProgress(true, `Baixando (${i + 1}/${targets.length}): ${item.originalName}`, ((i + 1) / targets.length) * 80);
        try {
          const blob = await fetchFileBlob(item);
          const folder = sanitizeAlbum(item.album || 'Main');
          let base = (item.originalName || item.fileName || `${item.id}.${item.extension}`).replace(/[\/\\:*?"<>|]/g, '_');
          let path = `${folder}/${base}`;
          if (used.has(path)) {
            const n = used.get(path) + 1;
            used.set(path, n);
            const dot = base.lastIndexOf('.');
            base = dot > 0 ? `${base.slice(0, dot)}_${n}${base.slice(dot)}` : `${base}_${n}`;
            path = `${folder}/${base}`;
          } else {
            used.set(path, 1);
          }
          zip.file(path, blob);
          ok++;
        } catch {}
      }

      if (ok === 0) throw new Error('Falha ao baixar os arquivos da nuvem.');

      setProgress(true, 'Compactando arquivo .ZIP...', 90);
      const zipBlob = await zip.generateAsync(
        { type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 6 } },
        (m) => setProgress(true, 'Gerando pacote .ZIP...', 80 + m.percent * 0.2)
      );

      const dateTag = new Date().toISOString().slice(0, 10);
      const label = albumFilter === 'ALL' ? 'Completo' : albumFilter.replace(/[^a-zA-Z0-9_-]/g, '_');
      triggerBlobDownload(zipBlob, `StashFlix_Backup_${label}_${dateTag}.zip`);
      setProgress(false);
      showToast(`Backup .ZIP concluído com ${ok} arquivo(s)!`, 'success');
    } catch (err) {
      setProgress(false);
      showToast(err.message || 'Erro ao gerar backup .ZIP.', 'error');
    } finally {
      isBusyZip = false;
    }
  }

  topbarZipBtn?.addEventListener('click', () => runZipExport('ALL'));
  overviewDownloadZipBtn?.addEventListener('click', () => runZipExport('ALL'));
  backupExportZipBtn?.addEventListener('click', () => runZipExport(backupAlbumSelect?.value || 'ALL'));

  goServerZipBtn?.addEventListener('click', async () => {
    if (!currentUser) return;
    const base = (goServerUrlInput?.value || '').trim().replace(/\/+$/, '');
    if (!base) return showToast('Informe a URL do servidor Go.', 'error');

    goServerZipBtn.disabled = true;
    try {
      const res = await fetch(`${base}/api/backup/export-zip/${encodeURIComponent(currentUser.uid)}`, {
        headers: { 'X-User-ID': currentUser.uid },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const blob = await res.blob();
      triggerBlobDownload(blob, `StashFlix_GoBackup_${new Date().toISOString().slice(0, 10)}.zip`);
      showToast('Backup .ZIP baixado do servidor Go!', 'success');
    } catch (err) {
      showToast(`Erro no servidor Go: ${err.message}`, 'error');
    } finally {
      goServerZipBtn.disabled = false;
    }
  });

  // Segurança & PIN dentro do Painel
  changePinForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!currentUser?.email) return;
    const pwd = secAccountPwd?.value || '';
    const p1 = (secNewPin?.value || '').replace(/\D/g, '').slice(0, 4);
    const p2 = (secConfirmPin?.value || '').replace(/\D/g, '').slice(0, 4);

    if (!/^\d{4}$/.test(p1)) return showToast('O novo PIN deve ter exatamente 4 dígitos.', 'error');
    if (p1 !== p2) return showToast('Os novos PINs não coincidem.', 'error');

    try {
      const cred = EmailAuthProvider.credential(currentUser.email, pwd);
      await reauthenticateWithCredential(currentUser, cred);
      const newHash = await hashPinSecret(p1, currentUser.uid);
      securityHashes = { ...(securityHashes || {}), user_pin_hash: newHash };
      await persistSecurityHashes(currentUser, securityHashes);
      changePinForm.reset();
      showToast('PIN principal alterado e sincronizado com sucesso!', 'success');
    } catch (err) {
      showToast(getFriendlyAuthError(err), 'error');
    }
  });

  fakePinForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!currentUser) return;
    const fakePin = (secFakePin?.value || '').replace(/\D/g, '').slice(0, 4);
    if (!/^\d{4}$/.test(fakePin)) return showToast('O PIN Falso precisa ter 4 dígitos.', 'error');

    const fakeHash = await hashPinSecret(fakePin, currentUser.uid);
    if (fakeHash === securityHashes?.user_pin_hash) {
      return showToast('O PIN Falso não pode ser igual ao PIN principal.', 'error');
    }
    securityHashes = { ...(securityHashes || {}), fake_pin_hash: fakeHash };
    await persistSecurityHashes(currentUser, securityHashes);
    fakePinForm.reset();
    showToast('PIN Falso (Cofre Isca) configurado com sucesso!', 'success');
  });

  removeFakePinBtn?.addEventListener('click', async () => {
    if (!currentUser || !securityHashes) return;
    const updated = { ...securityHashes };
    delete updated.fake_pin_hash;
    securityHashes = updated;
    await persistSecurityHashes(currentUser, securityHashes);
    showToast('PIN Falso removido.', 'info');
  });

  secSendResetBtn?.addEventListener('click', async () => {
    if (!currentUser?.email) return;
    secSendResetBtn.disabled = true;
    try {
      await sendPasswordResetEmail(auth, currentUser.email);
      showToast(`E-mail de redefinição enviado para ${currentUser.email}.`, 'success');
    } catch (err) {
      showToast(getFriendlyAuthError(err), 'error');
    } finally {
      secSendResetBtn.disabled = false;
    }
  });

  // Preview Modal Close
  function closePreview() {
    if (previewModal) previewModal.hidden = true;
    if (previewBody) previewBody.innerHTML = '';
    if (activePreviewUrl) {
      URL.revokeObjectURL(activePreviewUrl);
      activePreviewUrl = null;
    }
  }
  previewCloseBtn?.addEventListener('click', closePreview);
  previewModal?.addEventListener('click', (e) => {
    if (e.target === previewModal) closePreview();
  });

  // =========================================================
  // BOOT / AUTH SESSION LISTENER
  // =========================================================
  onAuthStateChanged(auth, async (user) => {
    if (!user) {
      window.location.href = '/index.html#acesso';
      return;
    }

    currentUser = user;
    if (pinUserEmailEl) pinUserEmailEl.textContent = user.email || user.uid;

    const { rtdbUser, hashes } = await loadUserRecordAndHashes(user.uid);
    rtdbUserData = rtdbUser;
    securityHashes = hashes;

    if (bootScreen) bootScreen.hidden = true;

    const sessionState = sessionStorage.getItem(`stashflix_panel_unlocked_${user.uid}`);
    if (securityHashes?.user_pin_hash && (sessionState === 'real' || sessionState === 'fake')) {
      isFakeVault = sessionState === 'fake';
      if (pinOverlay) pinOverlay.hidden = true;
      if (appShell) appShell.hidden = false;
      populateDashboardShell();
      if (isFakeVault) {
        allFiles = [];
        renderAllDashboardViews();
      } else {
        loadCloudFiles();
      }
    } else if (securityHashes?.user_pin_hash) {
      openPinLock('unlock');
    } else {
      openPinLock('setup');
    }
  });
});
