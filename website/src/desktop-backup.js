import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  EmailAuthProvider,
  reauthenticateWithCredential,
  signOut,
  onAuthStateChanged,
} from 'firebase/auth';
import { ref as dbRef, get, update, remove } from 'firebase/database';
import { ref as storageRef, getBlob, getDownloadURL, listAll, getMetadata, uploadString } from 'firebase/storage';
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

/**
 * Carrega os hashes de PIN sincronizados da conta (Realtime Database `users/{uid}` + Storage `.vault_security.json`).
 * Também migra automaticamente contas antigas que ainda possuam `preferences/user_pin` no Realtime Database.
 */
async function loadUserSecurityHashes(uid) {
  // 1. Realtime Database (banco principal ativo em stashflixapp-default-rtdb.firebaseio.com)
  try {
    const snap = await get(dbRef(rtdb, `users/${uid}`));
    if (snap.exists()) {
      const data = snap.val();
      if (data?.securityHashes?.user_pin_hash) {
        return data.securityHashes;
      }
      // Compatibilidade retroativa: se a conta já tem PIN salvo no RTDB legado, converte para hash SHA-256
      if (data?.preferences?.user_pin) {
        const migrated = {
          user_pin_hash: await hashPinSecret(String(data.preferences.user_pin), uid),
        };
        if (data?.preferences?.fake_pin) {
          migrated.fake_pin_hash = await hashPinSecret(String(data.preferences.fake_pin), uid);
        }
        return migrated;
      }
    }
  } catch {
    // Fallback para Storage
  }

  // 2. Firebase Storage privado (.vault_security.json)
  try {
    const secRef = storageRef(storage, `vault_backups/${uid}/.vault_security.json`);
    const blob = await getBlob(secRef);
    const parsed = JSON.parse(await blob.text());
    if (parsed?.securityHashes?.user_pin_hash) {
      return parsed.securityHashes;
    }
  } catch {}

  // 3. Cache local do navegador
  try {
    const localSaved = localStorage.getItem(`stashflix_pin_hash_${uid}`);
    if (localSaved) {
      return { user_pin_hash: localSaved };
    }
  } catch {}

  return null;
}

/**
 * Salva o hash SHA-256 do PIN (nunca texto puro) no Realtime Database (`users/{uid}/securityHashes`)
 * e no Firebase Storage privado (`.vault_security.json`).
 */
async function saveUserPinHash(user, newPin, existingHashes = null) {
  const pinHash = await hashPinSecret(newPin, user.uid);
  const securityHashes = {
    ...(existingHashes || {}),
    user_pin_hash: pinHash,
  };
  const updatedAt = new Date().toISOString();

  try {
    localStorage.setItem(`stashflix_pin_hash_${user.uid}`, pinHash);
  } catch {}

  // 1. Grava no Realtime Database (`users/{uid}`)
  try {
    await update(dbRef(rtdb, `users/${user.uid}`), {
      email: user.email || null,
      updatedAt,
      securityHashes,
    });
    // Limpa eventual PIN legado em texto puro
    await remove(dbRef(rtdb, `users/${user.uid}/preferences/user_pin`)).catch(() => {});
  } catch (e) {
    console.warn('Não foi possível salvar hash de PIN no Realtime Database:', e);
  }

  // 2. Espelha no Firebase Storage privado
  try {
    const secRef = storageRef(storage, `vault_backups/${user.uid}/.vault_security.json`);
    await uploadString(
      secRef,
      JSON.stringify({ version: 2, updatedAt, securityHashes }),
      'raw',
      { contentType: 'application/json' }
    );
  } catch (e) {
    console.warn('Não foi possível salvar hash de PIN no Storage:', e);
  }

  return securityHashes;
}

export function initDesktopBackupPortal() {
  const portalRoot = document.getElementById('desktop-backup-portal');
  if (!portalRoot) return;

  // Views principais (espelhando 100% o fluxo do celular: Auth -> PIN -> Cofre)
  const authView = document.getElementById('backup-auth-view');
  const pinView = document.getElementById('backup-pin-view');
  const dashboardView = document.getElementById('backup-dashboard-view');

  // Auth Tabs (Entrar / Criar Conta)
  const tabLoginBtn = document.getElementById('tab-auth-login');
  const tabRegisterBtn = document.getElementById('tab-auth-register');
  const loginForm = document.getElementById('backup-login-form');
  const registerForm = document.getElementById('backup-register-form');

  // Login Form
  const emailInput = document.getElementById('backup-email');
  const passwordInput = document.getElementById('backup-password');
  const togglePwdBtn = document.getElementById('toggle-backup-password');
  const loginBtn = document.getElementById('backup-login-btn');

  // Register Form
  const regEmailInput = document.getElementById('register-email');
  const regPasswordInput = document.getElementById('register-password');
  const regConfirmInput = document.getElementById('register-confirm-password');
  const registerBtn = document.getElementById('backup-register-btn');

  const authMessage = document.getElementById('backup-auth-message');

  // Forgot Password Panel
  const openForgotBtn = document.getElementById('open-forgot-password');
  const forgotPanel = document.getElementById('forgot-password-panel');
  const forgotEmailInput = document.getElementById('forgot-email-input');
  const sendResetBtn = document.getElementById('send-reset-email-btn');
  const cancelForgotBtn = document.getElementById('cancel-forgot-btn');

  // PIN Lock Screen elements (idêntico ao LockScreen.tsx + setup-pin / confirm-pin)
  const pinUserEmailEl = document.getElementById('pin-user-email');
  const pinTitleEl = document.getElementById('pin-screen-title');
  const pinSubtitleEl = document.getElementById('pin-screen-subtitle');
  const pinDotsContainer = document.getElementById('pin-dots-container');
  const pinDots = Array.from(document.querySelectorAll('#pin-dots-container .pin-dot'));
  const pinKeypad = document.getElementById('pin-keypad');
  const pinMessageEl = document.getElementById('pin-feedback-message');
  const pinSignoutBtn = document.getElementById('pin-signout-btn');

  // Recuperar PIN na Web (reautenticando com senha da conta — igual ao celular!)
  const openForgotPinBtn = document.getElementById('open-forgot-pin-btn');
  const forgotPinPanel = document.getElementById('forgot-pin-panel');
  const recoverPinAccountPwd = document.getElementById('recover-pin-account-pwd');
  const recoverPinNewPin = document.getElementById('recover-pin-new-pin');
  const confirmRecoverPinBtn = document.getElementById('confirm-recover-pin-btn');
  const sendResetFromPinBtn = document.getElementById('send-reset-from-pin-btn');
  const cancelRecoverPinBtn = document.getElementById('cancel-recover-pin-btn');

  // Dashboard elements
  const userEmailBadge = document.getElementById('backup-user-email');
  const vaultModeBadge = document.getElementById('vault-mode-badge');
  const lockVaultBtn = document.getElementById('backup-lock-btn');
  const logoutBtn = document.getElementById('backup-logout-btn');
  const refreshBtn = document.getElementById('backup-refresh-btn');
  const downloadAllBtn = document.getElementById('backup-download-zip-btn');
  const statFilesEl = document.getElementById('stat-total-files');
  const statAlbumsEl = document.getElementById('stat-total-albums');
  const statSizeEl = document.getElementById('stat-total-size');
  const albumFilterEl = document.getElementById('backup-album-filter');
  const searchInputEl = document.getElementById('backup-search-input');
  const filesListEl = document.getElementById('backup-files-list');
  const progressBox = document.getElementById('backup-progress-box');
  const progressText = document.getElementById('backup-progress-text');
  const progressPercent = document.getElementById('backup-progress-percent');
  const progressFill = document.getElementById('backup-progress-fill');
  const statusBanner = document.getElementById('backup-status-banner');

  // Preview modal
  const previewModal = document.getElementById('media-preview-modal');
  const previewTitle = document.getElementById('preview-modal-title');
  const previewBody = document.getElementById('preview-modal-body');
  const previewCloseBtn = document.getElementById('preview-modal-close');

  // Optional Self-hosted Go server mode
  const serverUrlInput = document.getElementById('backup-server-url');
  const serverZipBtn = document.getElementById('backup-server-zip-btn');

  // Estado da máquina de fluxo
  let currentUser = null;
  let securityHashes = null; // { user_pin_hash, fake_pin_hash?, kamikaze_pin_hash? }
  let pinMode = 'unlock'; // 'unlock' | 'setup' | 'confirm'
  let pinBuffer = '';
  let firstSetupPin = '';
  let isVaultUnlocked = false;
  let isFakeVault = false;

  let allFiles = [];
  let selectedAlbum = 'ALL';
  let isDownloadingZip = false;
  let activePreviewObjectUrl = null;

  function showView(viewName) {
    if (authView) authView.hidden = viewName !== 'auth';
    if (pinView) pinView.hidden = viewName !== 'pin';
    if (dashboardView) dashboardView.hidden = viewName !== 'dashboard';
  }

  function showAuthFeedback(msg, isError = true) {
    if (!authMessage) return;
    authMessage.textContent = msg;
    authMessage.className = `portal-feedback ${isError ? 'error' : 'success'}`;
    authMessage.hidden = false;
  }

  function showPinFeedback(msg, type = 'error') {
    if (!pinMessageEl) return;
    if (!msg) {
      pinMessageEl.hidden = true;
      return;
    }
    pinMessageEl.textContent = msg;
    pinMessageEl.className = `portal-feedback ${type}`;
    pinMessageEl.hidden = false;
  }

  function showBanner(msg, type = 'info') {
    if (!statusBanner) return;
    statusBanner.textContent = msg;
    statusBanner.className = `portal-feedback ${type}`;
    statusBanner.hidden = false;
  }

  function hideBanner() {
    if (statusBanner) statusBanner.hidden = true;
  }

  function setProgress(visible, text = '', pct = 0) {
    if (!progressBox) return;
    progressBox.hidden = !visible;
    if (progressText) progressText.textContent = text;
    if (progressPercent) progressPercent.textContent = `${Math.round(pct)}%`;
    if (progressFill) progressFill.style.width = `${Math.max(4, Math.min(100, pct))}%`;
  }

  // --- AUTH TABS (ENTRAR / CRIAR CONTA) ---
  function switchAuthTab(mode) {
    if (authMessage) authMessage.hidden = true;
    if (forgotPanel) forgotPanel.hidden = true;
    if (mode === 'register') {
      tabLoginBtn?.classList.remove('active');
      tabRegisterBtn?.classList.add('active');
      if (loginForm) loginForm.hidden = true;
      if (registerForm) registerForm.hidden = false;
    } else {
      tabRegisterBtn?.classList.remove('active');
      tabLoginBtn?.classList.add('active');
      if (registerForm) registerForm.hidden = true;
      if (loginForm) loginForm.hidden = false;
    }
  }

  tabLoginBtn?.addEventListener('click', () => switchAuthTab('login'));
  tabRegisterBtn?.addEventListener('click', () => switchAuthTab('register'));

  togglePwdBtn?.addEventListener('click', () => {
    if (!passwordInput) return;
    const isHidden = passwordInput.type === 'password';
    passwordInput.type = isHidden ? 'text' : 'password';
    togglePwdBtn.textContent = isHidden ? 'Ocultar' : 'Mostrar';
  });

  openForgotBtn?.addEventListener('click', () => {
    if (forgotPanel) {
      if (loginForm) loginForm.hidden = true;
      if (registerForm) registerForm.hidden = true;
      if (authMessage) authMessage.hidden = true;
      forgotPanel.hidden = false;
      if (forgotEmailInput && emailInput?.value) {
        forgotEmailInput.value = emailInput.value.trim();
      }
      forgotEmailInput?.focus();
    }
  });

  cancelForgotBtn?.addEventListener('click', () => {
    if (forgotPanel) forgotPanel.hidden = true;
    switchAuthTab('login');
  });

  sendResetBtn?.addEventListener('click', async () => {
    const email = (forgotEmailInput?.value || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      showAuthFeedback('Digite um endereço de e-mail válido para recuperação.', true);
      return;
    }

    sendResetBtn.disabled = true;
    sendResetBtn.textContent = 'Enviando...';
    try {
      await sendPasswordResetEmail(auth, email);
      switchAuthTab('login');
      showAuthFeedback(
        `Link de recuperação enviado para ${email}. Verifique sua caixa de entrada e a pasta de spam.`,
        false
      );
    } catch (err) {
      showAuthFeedback(getFriendlyAuthError(err), true);
    } finally {
      sendResetBtn.disabled = false;
      sendResetBtn.textContent = 'Enviar link de recuperação';
    }
  });

  loginForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = (emailInput?.value || '').trim().toLowerCase();
    const password = passwordInput?.value || '';

    if (!email || !password) {
      showAuthFeedback('Preencha e-mail e senha para acessar seu cofre.', true);
      return;
    }

    if (authMessage) authMessage.hidden = true;
    loginBtn.disabled = true;
    loginBtn.textContent = 'Autenticando...';

    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch (err) {
      showAuthFeedback(getFriendlyAuthError(err), true);
    } finally {
      loginBtn.disabled = false;
      loginBtn.textContent = 'Iniciar Sessão';
    }
  });

  registerForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = (regEmailInput?.value || '').trim().toLowerCase();
    const password = regPasswordInput?.value || '';
    const confirm = regConfirmInput?.value || '';

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      showAuthFeedback('Informe um endereço de e-mail válido.', true);
      return;
    }
    if (password.length < 6) {
      showAuthFeedback('A senha deve ter pelo menos 6 caracteres.', true);
      return;
    }
    if (password !== confirm) {
      showAuthFeedback('A confirmação de senha não coincide com a senha digitada.', true);
      return;
    }

    if (authMessage) authMessage.hidden = true;
    registerBtn.disabled = true;
    registerBtn.textContent = 'Criando conta...';

    try {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      try {
        await update(dbRef(rtdb, `users/${cred.user.uid}`), {
          email,
          planTier: 'free',
          updatedAt: new Date().toISOString(),
          preferences: {
            app_theme: 'red',
            disguise_mode: 'none',
            user_plan: 'FREE',
            recovery_email: email,
          },
        });
      } catch {}
    } catch (err) {
      showAuthFeedback(getFriendlyAuthError(err), true);
    } finally {
      registerBtn.disabled = false;
      registerBtn.textContent = 'Criar Conta';
    }
  });

  // --- PIN LOCK SCREEN LOGIC (IDÊNTICO AO CELULAR) ---
  function renderPinDots(isError = false) {
    pinDots.forEach((dot, idx) => {
      dot.classList.toggle('filled', idx < pinBuffer.length);
      dot.classList.toggle('error', isError);
    });
  }

  function triggerPinShake() {
    if (!pinDotsContainer) return;
    pinDotsContainer.classList.remove('shake');
    // Force reflow
    void pinDotsContainer.offsetWidth;
    pinDotsContainer.classList.add('shake');
  }

  function enterPinScreen(mode) {
    pinMode = mode;
    pinBuffer = '';
    if (mode !== 'confirm') firstSetupPin = '';
    showPinFeedback('');
    if (forgotPinPanel) forgotPinPanel.hidden = true;
    if (pinKeypad) pinKeypad.hidden = false;
    if (pinDotsContainer) pinDotsContainer.hidden = false;
    if (pinUserEmailEl && currentUser) {
      pinUserEmailEl.textContent = currentUser.email || currentUser.uid;
    }

    if (mode === 'unlock') {
      if (pinTitleEl) pinTitleEl.textContent = 'SISTEMA TRANCADO';
      if (pinSubtitleEl) pinSubtitleEl.textContent = 'DIGITE SEU PIN DE 4 DÍGITOS PARA ABRIR O COFRE';
      if (openForgotPinBtn) openForgotPinBtn.hidden = false;
    } else if (mode === 'setup') {
      if (pinTitleEl) pinTitleEl.textContent = 'CADASTRAR PIN';
      if (pinSubtitleEl) pinSubtitleEl.textContent = 'CRIE UM CÓDIGO PIN DE 4 DÍGITOS (IGUAL AO CELULAR)';
      if (openForgotPinBtn) openForgotPinBtn.hidden = true;
    } else if (mode === 'confirm') {
      if (pinTitleEl) pinTitleEl.textContent = 'CONFIRMAR PIN';
      if (pinSubtitleEl) pinSubtitleEl.textContent = 'DIGITE O MESMO PIN NOVAMENTE PARA CONFIRMAR';
      if (openForgotPinBtn) openForgotPinBtn.hidden = true;
    }

    renderPinDots(false);
    showView('pin');
  }

  async function unlockVault(fakeMode = false) {
    isVaultUnlocked = true;
    isFakeVault = fakeMode;
    showView('dashboard');

    if (userEmailBadge && currentUser) {
      userEmailBadge.textContent = currentUser.email || currentUser.uid;
    }
    if (vaultModeBadge) {
      vaultModeBadge.textContent = fakeMode ? '● COFRE ALTERNATIVO DESBLOQUEADO' : '● COFRE DESBLOQUEADO (PIN VERIFICADO)';
    }

    if (fakeMode) {
      allFiles = [];
      if (statFilesEl) statFilesEl.textContent = '0';
      if (statAlbumsEl) statAlbumsEl.textContent = '0';
      if (statSizeEl) statSizeEl.textContent = '0 KB';
      renderAlbumFilters();
      renderFilesList();
    } else if (currentUser) {
      await loadUserCloudFiles(currentUser);
    }
  }

  async function processCompletedPin(enteredPin) {
    if (!currentUser) return;

    if (pinMode === 'setup') {
      firstSetupPin = enteredPin;
      enterPinScreen('confirm');
      return;
    }

    if (pinMode === 'confirm') {
      if (enteredPin !== firstSetupPin) {
        renderPinDots(true);
        triggerPinShake();
        showPinFeedback('Os PINs não coincidem. Digite o novo PIN novamente.', 'error');
        setTimeout(() => {
          enterPinScreen('setup');
        }, 650);
        return;
      }

      showPinFeedback('Salvando PIN encriptado na sua conta...', 'info');
      securityHashes = await saveUserPinHash(currentUser, enteredPin, securityHashes);
      showPinFeedback('');
      await unlockVault(false);
      return;
    }

    // Modo 'unlock': valida hash SHA-256 contra PIN principal ou PIN falso (isca)
    const candidateHash = await hashPinSecret(enteredPin, currentUser.uid);

    if (securityHashes?.user_pin_hash && candidateHash === securityHashes.user_pin_hash) {
      await unlockVault(false);
    } else if (securityHashes?.fake_pin_hash && candidateHash === securityHashes.fake_pin_hash) {
      await unlockVault(true);
    } else {
      renderPinDots(true);
      triggerPinShake();
      showPinFeedback('ACESSO NEGADO — PIN incorreto. Tente novamente.', 'error');
      setTimeout(() => {
        pinBuffer = '';
        renderPinDots(false);
      }, 550);
    }
  }

  function handlePinDigit(digit) {
    if (pinBuffer.length >= 4) return;
    showPinFeedback('');
    pinBuffer += digit;
    renderPinDots(false);
    if (pinBuffer.length === 4) {
      processCompletedPin(pinBuffer);
    }
  }

  function handlePinBackspace() {
    if (pinBuffer.length === 0) return;
    pinBuffer = pinBuffer.slice(0, -1);
    renderPinDots(false);
  }

  pinKeypad?.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-pin-key]');
    if (!btn) return;
    const key = btn.getAttribute('data-pin-key');
    if (key === 'del') handlePinBackspace();
    else if (key && /^\d$/.test(key)) handlePinDigit(key);
  });

  // Suporte ao teclado físico no Desktop quando a tela de PIN está visível
  document.addEventListener('keydown', (e) => {
    if (!pinView || pinView.hidden) return;
    if (forgotPinPanel && !forgotPinPanel.hidden) return;
    const tag = (document.activeElement?.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea') return;

    if (/^\d$/.test(e.key)) {
      e.preventDefault();
      handlePinDigit(e.key);
    } else if (e.key === 'Backspace') {
      e.preventDefault();
      handlePinBackspace();
    }
  });

  // Recuperar PIN na Web (igual ao celular: reautentica com senha da conta ou envia e-mail)
  openForgotPinBtn?.addEventListener('click', () => {
    if (forgotPinPanel) {
      if (pinKeypad) pinKeypad.hidden = true;
      if (pinDotsContainer) pinDotsContainer.hidden = true;
      if (openForgotPinBtn) openForgotPinBtn.hidden = true;
      forgotPinPanel.hidden = false;
      if (recoverPinAccountPwd) recoverPinAccountPwd.value = '';
      if (recoverPinNewPin) recoverPinNewPin.value = '';
      recoverPinAccountPwd?.focus();
    }
  });

  cancelRecoverPinBtn?.addEventListener('click', () => {
    if (forgotPinPanel) forgotPinPanel.hidden = true;
    if (pinKeypad) pinKeypad.hidden = false;
    if (pinDotsContainer) pinDotsContainer.hidden = false;
    if (openForgotPinBtn) openForgotPinBtn.hidden = false;
  });

  confirmRecoverPinBtn?.addEventListener('click', async () => {
    if (!currentUser?.email) return;
    const pwd = recoverPinAccountPwd?.value || '';
    const newPin = (recoverPinNewPin?.value || '').replace(/\D/g, '').slice(0, 4);

    if (!pwd) {
      showPinFeedback('Digite a senha da sua conta StashFlix para confirmar sua identidade.', 'error');
      return;
    }
    if (!/^\d{4}$/.test(newPin)) {
      showPinFeedback('O novo PIN deve conter exatamente 4 dígitos numéricos.', 'error');
      return;
    }

    confirmRecoverPinBtn.disabled = true;
    confirmRecoverPinBtn.textContent = 'Verificando...';
    try {
      const credential = EmailAuthProvider.credential(currentUser.email, pwd);
      await reauthenticateWithCredential(currentUser, credential);
      securityHashes = await saveUserPinHash(currentUser, newPin, securityHashes);
      if (forgotPinPanel) forgotPinPanel.hidden = true;
      showPinFeedback('');
      await unlockVault(false);
      showBanner('Novo PIN definido e sincronizado com a sua conta!', 'success');
    } catch (err) {
      showPinFeedback(getFriendlyAuthError(err), 'error');
    } finally {
      confirmRecoverPinBtn.disabled = false;
      confirmRecoverPinBtn.textContent = 'Redefinir PIN agora';
    }
  });

  sendResetFromPinBtn?.addEventListener('click', async () => {
    if (!currentUser?.email) return;
    sendResetFromPinBtn.disabled = true;
    try {
      await sendPasswordResetEmail(auth, currentUser.email);
      showPinFeedback(
        `Link de recuperação de senha enviado para ${currentUser.email}. Após alterar sua senha, use-a acima para redefinir o PIN.`,
        'success'
      );
    } catch (err) {
      showPinFeedback(getFriendlyAuthError(err), 'error');
    } finally {
      sendResetFromPinBtn.disabled = false;
    }
  });

  // Trancar Cofre (volta para tela de PIN sem deslogar da conta — igual ao celular!)
  lockVaultBtn?.addEventListener('click', () => {
    isVaultUnlocked = false;
    isFakeVault = false;
    allFiles = [];
    enterPinScreen('unlock');
  });

  const handleSignOut = async () => {
    isVaultUnlocked = false;
    isFakeVault = false;
    securityHashes = null;
    allFiles = [];
    await signOut(auth);
  };

  logoutBtn?.addEventListener('click', handleSignOut);
  pinSignoutBtn?.addEventListener('click', handleSignOut);

  // --- PREVIEW MODAL ---
  function closePreviewModal() {
    if (previewModal) previewModal.hidden = true;
    if (previewBody) previewBody.innerHTML = '';
    if (activePreviewObjectUrl) {
      URL.revokeObjectURL(activePreviewObjectUrl);
      activePreviewObjectUrl = null;
    }
  }

  previewCloseBtn?.addEventListener('click', closePreviewModal);
  previewModal?.addEventListener('click', (e) => {
    if (e.target === previewModal) closePreviewModal();
  });

  // --- CLOUD FILES LISTING, PREVIEW & ZIP DOWNLOAD ---
  function getFilteredFiles() {
    const q = (searchInputEl?.value || '').trim().toLowerCase();
    return allFiles.filter((f) => {
      const albumMatch = selectedAlbum === 'ALL' || (f.album || 'Main') === selectedAlbum;
      const nameStr = `${f.originalName || ''} ${f.fileName || ''} ${f.album || ''}`.toLowerCase();
      const queryMatch = !q || nameStr.includes(q);
      return albumMatch && queryMatch;
    });
  }

  function renderAlbumFilters() {
    if (!albumFilterEl) return;
    const albums = Array.from(new Set(allFiles.map((f) => f.album || 'Main'))).sort();
    const chips = [
      `<button type="button" class="album-chip ${selectedAlbum === 'ALL' ? 'active' : ''}" data-album="ALL">Todos (${allFiles.length})</button>`,
      ...albums.map((album) => {
        const count = allFiles.filter((f) => (f.album || 'Main') === album).length;
        return `<button type="button" class="album-chip ${selectedAlbum === album ? 'active' : ''}" data-album="${escapeHtml(album)}">${escapeHtml(album)} (${count})</button>`;
      }),
    ];
    albumFilterEl.innerHTML = chips.join('');

    albumFilterEl.querySelectorAll('.album-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedAlbum = btn.getAttribute('data-album') || 'ALL';
        renderAlbumFilters();
        renderFilesList();
      });
    });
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

  function renderFilesList() {
    if (!filesListEl) return;
    const filtered = getFilteredFiles();

    if (downloadAllBtn) {
      downloadAllBtn.disabled = filtered.length === 0 || isDownloadingZip;
      downloadAllBtn.textContent =
        selectedAlbum === 'ALL'
          ? `⬇ BAIXAR BACKUP COMPLETO (.ZIP) — ${filtered.length} ${filtered.length === 1 ? 'ARQUIVO' : 'ARQUIVOS'}`
          : `⬇ BAIXAR ÁLBUM "${selectedAlbum}" (.ZIP) — ${filtered.length} ${filtered.length === 1 ? 'ARQUIVO' : 'ARQUIVOS'}`;
    }

    if (filtered.length === 0) {
      filesListEl.innerHTML = `
        <div class="empty-cloud-box">
          <div class="empty-cloud-icon">☁️</div>
          <h4>Nenhum arquivo encontrado na nuvem</h4>
          <p>No app StashFlix do seu celular, abra a aba <strong>Cofre &rarr; Na Nuvem</strong> e toque em <strong>Sincronizar Agora</strong>. Assim que o upload terminar, clique em <strong>Atualizar</strong> aqui para baixar tudo no Desktop.</p>
        </div>
      `;
      return;
    }

    filesListEl.innerHTML = filtered
      .map((file) => {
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
          <div class="cloud-file-row">
            <div class="cloud-file-meta">
              <div class="cloud-file-badge">${cat.icon}</div>
              <div class="cloud-file-text">
                <div class="cloud-file-title" title="${escapeHtml(file.originalName || file.fileName)}">${escapeHtml(file.originalName || file.fileName)}</div>
                <div class="cloud-file-sub">
                  <span class="tag-album">${escapeHtml(file.album || 'Main')}</span>
                  <span>${cat.label} • ${formatBytes(file.size)} • ${dateStr}</span>
                </div>
              </div>
            </div>
            <div class="cloud-row-actions">
              ${cat.type !== 'other' ? `<button type="button" class="btn-preview-single" data-preview-id="${escapeHtml(file.id)}">Abrir</button>` : ''}
              <button type="button" class="btn-download-single" data-file-id="${escapeHtml(file.id)}">Baixar</button>
            </div>
          </div>
        `;
      })
      .join('');

    filesListEl.querySelectorAll('.btn-preview-single').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-preview-id');
        const target = allFiles.find((f) => f.id === id);
        if (!target || !previewModal || !previewBody) return;

        btn.disabled = true;
        try {
          const blob = await fetchFileBlob(target);
          if (activePreviewObjectUrl) URL.revokeObjectURL(activePreviewObjectUrl);
          activePreviewObjectUrl = URL.createObjectURL(blob);
          const cat = getFileCategory(target.extension);

          if (previewTitle) previewTitle.textContent = target.originalName || target.fileName || 'Visualização';
          if (cat.type === 'image') {
            previewBody.innerHTML = `<img src="${activePreviewObjectUrl}" alt="Preview" class="preview-media" />`;
          } else if (cat.type === 'video') {
            previewBody.innerHTML = `<video src="${activePreviewObjectUrl}" controls autoplay class="preview-media"></video>`;
          } else if (cat.type === 'audio') {
            previewBody.innerHTML = `<audio src="${activePreviewObjectUrl}" controls autoplay style="width:100%"></audio>`;
          }
          previewModal.hidden = false;
        } catch (err) {
          showBanner(`Não foi possível abrir o arquivo: ${err.message}`, 'error');
        } finally {
          btn.disabled = false;
        }
      });
    });

    filesListEl.querySelectorAll('.btn-download-single').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-file-id');
        const target = allFiles.find((f) => f.id === id);
        if (!target) return;

        btn.disabled = true;
        btn.textContent = 'Baixando...';
        try {
          const blob = await fetchFileBlob(target);
          const safeName = target.originalName || target.fileName || `${target.id}.${target.extension || 'bin'}`;
          triggerBlobDownload(blob, safeName);
        } catch (err) {
          showBanner(`Não foi possível baixar "${target.originalName || target.id}": ${err.message}`, 'error');
        } finally {
          btn.disabled = false;
          btn.textContent = 'Baixar';
        }
      });
    });
  }

  async function loadFilesFromStorageFallback(uid) {
    const results = [];
    const rootRef = storageRef(storage, `vault_backups/${uid}`);
    const rootList = await listAll(rootRef);

    const inspectItem = async (itemRef, albumName) => {
      if (itemRef.name.startsWith('.')) return;
      try {
        const [meta, downloadUrl] = await Promise.all([getMetadata(itemRef), getDownloadURL(itemRef)]);
        const fileName = itemRef.name;
        const ext = fileName.includes('.') ? fileName.split('.').pop().toLowerCase() : 'bin';
        const id = fileName.replace(new RegExp(`\\.${ext}$`, 'i'), '');
        results.push({
          id,
          fileName,
          originalName: meta.customMetadata?.originalName || fileName,
          album: meta.customMetadata?.album || albumName,
          extension: ext,
          size: Number(meta.size) || 0,
          storagePath: itemRef.fullPath,
          downloadUrl,
          uploadedAt: meta.timeCreated || new Date().toISOString(),
        });
      } catch {}
    };

    for (const folderRef of rootList.prefixes) {
      const subList = await listAll(folderRef);
      for (const itemRef of subList.items) {
        await inspectItem(itemRef, folderRef.name);
      }
    }
    for (const itemRef of rootList.items) {
      await inspectItem(itemRef, 'Main');
    }

    results.sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime());
    return results;
  }

  function normalizeRtdbFileEntry(key, val) {
    if (!val || typeof val !== 'object') return null;
    const downloadUrl = val.downloadUrl || val.url || val.fileUrl || '';
    const storagePath = val.storagePath || val.path || '';
    if (!downloadUrl && !storagePath && !val.fileName && !val.originalName) return null;

    const fileName = val.fileName || val.name || `${key}.${val.extension || 'jpg'}`;
    const ext =
      val.extension ||
      (fileName.includes('.') ? fileName.split('.').pop().toLowerCase() : 'jpg') ||
      'jpg';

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

  async function loadUserCloudFiles(user) {
    hideBanner();
    if (filesListEl) {
      filesListEl.innerHTML = `<div class="empty-cloud-box"><p>Carregando catálogo da nuvem...</p></div>`;
    }

    try {
      let records = [];
      try {
        const snapshot = await get(dbRef(rtdb, `users/${user.uid}/vault_files`));
        if (snapshot.exists()) {
          const raw = snapshot.val();
          if (raw && typeof raw === 'object') {
            if (raw.main && typeof raw.main === 'object') {
              for (const [k, v] of Object.entries(raw.main)) {
                const item = normalizeRtdbFileEntry(k, v);
                if (item) records.push(item);
              }
            }
            for (const [k, v] of Object.entries(raw)) {
              if (k === 'main' || k === 'decoy') continue;
              const item = normalizeRtdbFileEntry(k, v);
              if (item && !records.some((x) => x.id === item.id)) {
                records.push(item);
              }
            }
          }
          records.sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime());
        }
      } catch {
        // Fallback direto para Storage
      }

      if (records.length === 0) {
        records = await loadFilesFromStorageFallback(user.uid);
      }

      allFiles = records;

      const totalBytes = allFiles.reduce((acc, f) => acc + (Number(f.size) || 0), 0);
      const uniqueAlbums = new Set(allFiles.map((f) => f.album || 'Main'));

      if (statFilesEl) statFilesEl.textContent = String(allFiles.length);
      if (statAlbumsEl) statAlbumsEl.textContent = String(uniqueAlbums.size);
      if (statSizeEl) statSizeEl.textContent = formatBytes(totalBytes);

      renderAlbumFilters();
      renderFilesList();
    } catch (err) {
      showBanner(`Erro ao consultar backups na nuvem: ${err.message}`, 'error');
      allFiles = [];
      renderFilesList();
    }
  }

  refreshBtn?.addEventListener('click', () => {
    if (currentUser && !isFakeVault) loadUserCloudFiles(currentUser);
  });

  searchInputEl?.addEventListener('input', () => {
    renderFilesList();
  });

  // Download completo em .ZIP organizado por pastas de álbum no Desktop
  downloadAllBtn?.addEventListener('click', async () => {
    const targets = getFilteredFiles();
    if (targets.length === 0 || isDownloadingZip) return;

    isDownloadingZip = true;
    hideBanner();
    downloadAllBtn.disabled = true;
    setProgress(true, `Preparando download de ${targets.length} arquivos...`, 2);

    try {
      const zip = new JSZip();
      const usedPaths = new Map();
      let successCount = 0;
      let failedCount = 0;

      for (let i = 0; i < targets.length; i++) {
        const item = targets[i];
        const pct = Math.round(((i + 1) / targets.length) * 80);
        setProgress(true, `Baixando (${i + 1}/${targets.length}): ${item.originalName || item.fileName}`, pct);

        try {
          const blob = await fetchFileBlob(item);
          const albumName = (item.album || 'Main').replace(/[\/\\:*?"<>|]/g, '-');
          let baseName = (item.originalName || item.fileName || `${item.id}.${item.extension || 'bin'}`).replace(
            /[\/\\:*?"<>|]/g,
            '_'
          );

          let entryPath = `${albumName}/${baseName}`;
          if (usedPaths.has(entryPath)) {
            const count = usedPaths.get(entryPath) + 1;
            usedPaths.set(entryPath, count);
            const dot = baseName.lastIndexOf('.');
            baseName = dot > 0 ? `${baseName.slice(0, dot)}_${count}${baseName.slice(dot)}` : `${baseName}_${count}`;
            entryPath = `${albumName}/${baseName}`;
          } else {
            usedPaths.set(entryPath, 1);
          }

          zip.file(entryPath, blob);
          successCount++;
        } catch {
          failedCount++;
        }
      }

      if (successCount === 0) {
        throw new Error('Não foi possível baixar nenhum arquivo da nuvem. Verifique sua conexão.');
      }

      setProgress(true, 'Compactando arquivo .ZIP no navegador...', 90);
      const zipBlob = await zip.generateAsync(
        { type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 6 } },
        (metadata) => {
          setProgress(true, 'Gerando pacote .ZIP...', 80 + metadata.percent * 0.2);
        }
      );

      const dateTag = new Date().toISOString().slice(0, 10);
      const suffix = selectedAlbum === 'ALL' ? 'Completo' : selectedAlbum.replace(/[^a-zA-Z0-9_-]/g, '_');
      triggerBlobDownload(zipBlob, `StashFlix_Backup_${suffix}_${dateTag}.zip`);

      setProgress(false);
      showBanner(
        `Backup .ZIP gerado com sucesso (${successCount} arquivo${successCount === 1 ? '' : 's'}${failedCount > 0 ? `, ${failedCount} falha(s)` : ''}).`,
        'success'
      );
    } catch (err) {
      setProgress(false);
      showBanner(err.message || 'Falha ao gerar backup completo.', 'error');
    } finally {
      isDownloadingZip = false;
      renderFilesList();
    }
  });

  // Download opcional direto de um Go Backend self-hosted
  serverZipBtn?.addEventListener('click', async () => {
    const user = currentUser;
    const baseUrl = (serverUrlInput?.value || '').trim().replace(/\/+$/, '');
    if (!user || !baseUrl) {
      showBanner('Informe a URL do seu servidor backend Go (ex: http://localhost:8080).', 'error');
      return;
    }

    serverZipBtn.disabled = true;
    serverZipBtn.textContent = 'Baixando do Servidor...';
    hideBanner();
    try {
      const res = await fetch(`${baseUrl}/api/backup/export-zip/${encodeURIComponent(user.uid)}`, {
        headers: { 'X-User-ID': user.uid },
      });
      if (!res.ok) {
        throw new Error(`Servidor retornou HTTP ${res.status}`);
      }
      const blob = await res.blob();
      triggerBlobDownload(blob, `StashFlix_ServerBackup_${new Date().toISOString().slice(0, 10)}.zip`);
      showBanner('Backup completo baixado diretamente do seu servidor Go!', 'success');
    } catch (err) {
      showBanner(`Erro ao baixar do servidor próprio: ${err.message}`, 'error');
    } finally {
      serverZipBtn.disabled = false;
      serverZipBtn.textContent = 'Baixar .ZIP do Servidor Go';
    }
  });

  // Listener de sessão Firebase Auth -> SEMPRE exige verificação de PIN antes de abrir o cofre (igual ao celular!)
  onAuthStateChanged(auth, async (user) => {
    currentUser = user;
    if (!user) {
      isVaultUnlocked = false;
      isFakeVault = false;
      securityHashes = null;
      allFiles = [];
      selectedAlbum = 'ALL';
      hideBanner();
      setProgress(false);
      showView('auth');
      return;
    }

    // Usuário autenticado via e-mail/senha -> entra na barreira de PIN (igual ao celular)
    isVaultUnlocked = false;
    isFakeVault = false;
    showView('pin');
    if (pinUserEmailEl) pinUserEmailEl.textContent = user.email || user.uid;
    if (pinTitleEl) pinTitleEl.textContent = 'CARREGANDO SEGURANÇA...';
    if (pinSubtitleEl) pinSubtitleEl.textContent = 'VERIFICANDO PIN DA CONTA';

    securityHashes = await loadUserSecurityHashes(user.uid);
    if (securityHashes?.user_pin_hash) {
      enterPinScreen('unlock');
    } else {
      enterPinScreen('setup');
    }
  });
}
