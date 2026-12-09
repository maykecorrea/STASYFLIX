import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  onAuthStateChanged,
} from 'firebase/auth';
import { ref as dbRef, update } from 'firebase/database';
import { auth, rtdb, getFriendlyAuthError } from './firebase.js';

document.addEventListener('DOMContentLoaded', () => {
  const yearEl = document.getElementById('year');
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  const portalRoot = document.getElementById('homepage-auth-portal');
  if (!portalRoot) return;

  const navPanelBtn = document.getElementById('nav-panel-cta');
  const heroPanelBtn = document.getElementById('hero-panel-cta');

  const tabLoginBtn = document.getElementById('tab-auth-login');
  const tabRegisterBtn = document.getElementById('tab-auth-register');
  const loginForm = document.getElementById('backup-login-form');
  const registerForm = document.getElementById('backup-register-form');

  const emailInput = document.getElementById('backup-email');
  const passwordInput = document.getElementById('backup-password');
  const togglePwdBtn = document.getElementById('toggle-backup-password');
  const loginBtn = document.getElementById('backup-login-btn');

  const regEmailInput = document.getElementById('register-email');
  const regPasswordInput = document.getElementById('register-password');
  const regConfirmInput = document.getElementById('register-confirm-password');
  const registerBtn = document.getElementById('backup-register-btn');

  const authMessage = document.getElementById('backup-auth-message');
  const openForgotBtn = document.getElementById('open-forgot-password');
  const forgotPanel = document.getElementById('forgot-password-panel');
  const forgotEmailInput = document.getElementById('forgot-email-input');
  const sendResetBtn = document.getElementById('send-reset-email-btn');
  const cancelForgotBtn = document.getElementById('cancel-forgot-btn');

  const alreadyLoggedBox = document.getElementById('already-logged-box');
  const alreadyLoggedEmail = document.getElementById('already-logged-email');
  const authFormsContainer = document.getElementById('auth-forms-container');

  function showFeedback(msg, type = 'error') {
    if (!authMessage) return;
    authMessage.textContent = msg;
    authMessage.className = `portal-feedback ${type}`;
    authMessage.hidden = false;
  }

  function hideFeedback() {
    if (authMessage) authMessage.hidden = true;
  }

  function switchAuthTab(mode) {
    hideFeedback();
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
    hideFeedback();
    if (loginForm) loginForm.hidden = true;
    if (registerForm) registerForm.hidden = true;
    if (forgotPanel) {
      forgotPanel.hidden = false;
      if (forgotEmailInput && emailInput?.value) {
        forgotEmailInput.value = emailInput.value.trim();
      }
      forgotEmailInput?.focus();
    }
  });

  cancelForgotBtn?.addEventListener('click', () => {
    switchAuthTab('login');
  });

  sendResetBtn?.addEventListener('click', async () => {
    const email = (forgotEmailInput?.value || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      showFeedback('Digite um endereço de e-mail válido para recuperação.', 'error');
      return;
    }

    sendResetBtn.disabled = true;
    sendResetBtn.textContent = 'Enviando...';
    try {
      await sendPasswordResetEmail(auth, email);
      switchAuthTab('login');
      showFeedback(
        `Link de recuperação enviado para ${email}. Verifique sua caixa de entrada e spam.`,
        'success'
      );
    } catch (err) {
      showFeedback(getFriendlyAuthError(err), 'error');
    } finally {
      sendResetBtn.disabled = false;
      sendResetBtn.textContent = 'Enviar link de recuperação';
    }
  });

  let redirectingOnSubmit = false;

  loginForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = (emailInput?.value || '').trim().toLowerCase();
    const password = passwordInput?.value || '';

    if (!email || !password) {
      showFeedback('Preencha e-mail e senha para entrar.', 'error');
      return;
    }

    hideFeedback();
    loginBtn.disabled = true;
    loginBtn.textContent = 'Autenticando...';
    redirectingOnSubmit = true;

    try {
      await signInWithEmailAndPassword(auth, email, password);
      showFeedback('Login confirmado! Redirecionando para o Painel...', 'success');
      window.location.href = '/panel.html';
    } catch (err) {
      redirectingOnSubmit = false;
      showFeedback(getFriendlyAuthError(err), 'error');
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
      showFeedback('Informe um endereço de e-mail válido.', 'error');
      return;
    }
    if (password.length < 6) {
      showFeedback('A senha deve ter pelo menos 6 caracteres.', 'error');
      return;
    }
    if (password !== confirm) {
      showFeedback('A confirmação de senha não coincide com a senha digitada.', 'error');
      return;
    }

    hideFeedback();
    registerBtn.disabled = true;
    registerBtn.textContent = 'Criando conta...';
    redirectingOnSubmit = true;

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
      showFeedback('Conta criada! Redirecionando para o Painel...', 'success');
      window.location.href = '/panel.html';
    } catch (err) {
      redirectingOnSubmit = false;
      showFeedback(getFriendlyAuthError(err), 'error');
      registerBtn.disabled = false;
      registerBtn.textContent = 'Criar Conta';
    }
  });

  onAuthStateChanged(auth, (user) => {
    if (user && !redirectingOnSubmit) {
      if (navPanelBtn) {
        navPanelBtn.textContent = 'Abrir Meu Painel →';
        navPanelBtn.setAttribute('href', '/panel.html');
      }
      if (heroPanelBtn) {
        heroPanelBtn.textContent = 'ACESSAR MEU PAINEL →';
        heroPanelBtn.setAttribute('href', '/panel.html');
      }
      if (authFormsContainer) authFormsContainer.hidden = true;
      if (alreadyLoggedBox) alreadyLoggedBox.hidden = false;
      if (alreadyLoggedEmail) alreadyLoggedEmail.textContent = user.email || user.uid;
    } else if (!user) {
      if (navPanelBtn) {
        navPanelBtn.textContent = 'Acessar Cofre';
        navPanelBtn.setAttribute('href', '#acesso');
      }
      if (heroPanelBtn) {
        heroPanelBtn.textContent = 'ENTRAR NO COFRE WEB';
        heroPanelBtn.setAttribute('href', '#acesso');
      }
      if (alreadyLoggedBox) alreadyLoggedBox.hidden = true;
      if (authFormsContainer) authFormsContainer.hidden = false;
    }
  });
});
