import { signInWithEmailAndPassword, deleteUser, signOut } from 'firebase/auth';
import { ref as dbRef, remove } from 'firebase/database';
import { ref as storageRef, listAll, deleteObject } from 'firebase/storage';
import { auth, rtdb, storage } from './firebase.js';

const form = document.getElementById('delete-account-form');
const emailInput = document.getElementById('del-email');
const pwdInput = document.getElementById('del-password');
const modeSelect = document.getElementById('del-mode');
const submitBtn = document.getElementById('del-submit-btn');
const feedback = document.getElementById('del-feedback');

function showFeedback(message, type = 'info') {
  feedback.textContent = message;
  feedback.className = `portal-feedback ${type}`;
  feedback.hidden = false;
}

async function deleteStorageRecursive(folderRef) {
  try {
    const res = await listAll(folderRef);
    for (const item of res.items) {
      await deleteObject(item).catch(() => {});
    }
    for (const prefix of res.prefixes) {
      await deleteStorageRecursive(prefix);
    }
  } catch {
    // Ignore empty or missing folder
  }
}

if (form) {
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = (emailInput.value || '').trim();
    const password = pwdInput.value || '';
    const mode = modeSelect.value;

    const confirmText =
      mode === 'full_account'
        ? 'Tem certeza? Esta ação apagará PERMANENTEMENTE sua conta StashFlix e todos os backups na nuvem. Não há como desfazer.'
        : 'Tem certeza? Todos os arquivos e metadados salvos na nuvem da sua conta serão apagados permanentemente.';

    if (!window.confirm(confirmText)) return;

    submitBtn.disabled = true;
    submitBtn.textContent = 'PROCESSANDO EXCLUSÃO...';
    showFeedback('Autenticando e removendo dados da nuvem...', 'info');

    try {
      const cred = await signInWithEmailAndPassword(auth, email, password);
      const user = cred.user;

      // 1. Apaga todos os arquivos do usuário no Firebase Storage
      await deleteStorageRecursive(storageRef(storage, `vault_backups/${user.uid}`));

      // 2. Apaga os dados do usuário no Realtime Database
      if (mode === 'full_account') {
        await remove(dbRef(rtdb, `users/${user.uid}`)).catch(() => {});
        await deleteUser(user);
        showFeedback(
          'Conta e todos os dados na nuvem foram excluídos permanentemente com sucesso.',
          'success'
        );
      } else {
        await remove(dbRef(rtdb, `users/${user.uid}/vault_files`)).catch(() => {});
        await remove(dbRef(rtdb, `users/${user.uid}/preferences`)).catch(() => {});
        await signOut(auth).catch(() => {});
        showFeedback(
          'Todos os arquivos de backup e dados da nuvem foram apagados permanentemente. Sua conta permanece ativa.',
          'success'
        );
      }

      form.reset();
    } catch (err) {
      const code = err?.code || '';
      if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
        showFeedback('E-mail ou senha incorretos. Verifique suas credenciais ou solicite por e-mail em suporte@stashflix.app.', 'error');
      } else if (code === 'auth/too-many-requests') {
        showFeedback('Muitas tentativas. Aguarde alguns minutos e tente novamente.', 'error');
      } else {
        showFeedback(err?.message || 'Não foi possível concluir a exclusão agora. Contate suporte@stashflix.app.', 'error');
      }
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'CONFIRMAR EXCLUSÃO IMEDIATA';
    }
  });
}
