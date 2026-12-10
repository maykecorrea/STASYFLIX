import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  Image,
  Modal,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { signInWithEmailAndPassword, sendPasswordResetEmail } from 'firebase/auth';
import { auth } from '@/src/services/FirebaseConfig';
import { useAppContext } from '@/src/contexts/AppContext';
import { getFriendlyFirebaseAuthError, isValidEmail } from '@/src/services/FirebaseAuthErrors';
import { LanguageFlagButton } from '@/components/LanguagePickerModal';
import { Ionicons } from '@expo/vector-icons';

export default function LoginScreen() {
  const router = useRouter();
  const { activePalette: currentColors, colorSchemeMode, setColorSchemeMode, t } = useAppContext();
  const isDark = currentColors.background !== '#FFFFFF';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  // Modal Esqueci Minha Senha
  const [forgotModalVisible, setForgotModalVisible] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetLoading, setResetLoading] = useState(false);

  const handleLogin = async () => {
    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !password) {
      Alert.alert('Campos Obrigatórios', 'Informe seu e-mail e sua senha para continuar.');
      return;
    }
    if (!isValidEmail(trimmedEmail)) {
      Alert.alert('E-mail Inválido', 'Digite um endereço de e-mail válido.');
      return;
    }

    setLoading(true);
    try {
      await signInWithEmailAndPassword(auth, trimmedEmail, password);
    } catch (error: any) {
      Alert.alert('Acesso Negado', getFriendlyFirebaseAuthError(error));
    } finally {
      setLoading(false);
    }
  };

  const openForgotModal = () => {
    setResetEmail(email.trim().toLowerCase());
    setForgotModalVisible(true);
  };

  const handleSendPasswordReset = async () => {
    const trimmed = resetEmail.trim().toLowerCase();
    if (!trimmed || !isValidEmail(trimmed)) {
      Alert.alert('E-mail Inválido', 'Informe um endereço de e-mail válido para receber o link de recuperação.');
      return;
    }

    setResetLoading(true);
    try {
      await sendPasswordResetEmail(auth, trimmed);
      setForgotModalVisible(false);
      Alert.alert(
        'E-mail de Recuperação Enviado',
        `Enviamos um link para redefinir sua senha para ${trimmed}.\n\nVerifique sua caixa de entrada e a pasta de spam.`
      );
    } catch (error: any) {
      Alert.alert('Falha no Envio', getFriendlyFirebaseAuthError(error));
    } finally {
      setResetLoading(false);
    }
  };

  const toggleTheme = () => {
    if (colorSchemeMode === 'dark') setColorSchemeMode('light');
    else if (colorSchemeMode === 'light') setColorSchemeMode('system');
    else setColorSchemeMode('dark');
  };

  const getThemeIcon = () => {
    if (colorSchemeMode === 'dark') return 'moon';
    if (colorSchemeMode === 'light') return 'sunny';
    return 'phone-portrait-outline';
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: currentColors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.langToggle}>
        <LanguageFlagButton />
      </View>

      <TouchableOpacity style={styles.themeToggle} onPress={toggleTheme} activeOpacity={0.7}>
        <Ionicons name={getThemeIcon()} size={24} color={currentColors.text} />
      </TouchableOpacity>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Image
          source={isDark ? require('@/assets/images/logo-dark.png') : require('@/assets/images/logo.png')}
          style={styles.logo}
        />
        <Text style={[styles.subtitle, { color: currentColors.tint }]}>{t('login_subtitle')}</Text>

        <View style={styles.inputContainer}>
          <View
            style={[
              styles.inputWrapper,
              { backgroundColor: currentColors.surface, borderColor: currentColors.border },
            ]}
          >
            <Ionicons name="mail-outline" size={20} color={currentColors.textSecondary} style={styles.inputIcon} />
            <TextInput
              style={[styles.input, { color: currentColors.text }]}
              placeholder={t('email_placeholder')}
              placeholderTextColor={currentColors.textSecondary}
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              textContentType="emailAddress"
            />
          </View>

          <View
            style={[
              styles.inputWrapper,
              { backgroundColor: currentColors.surface, borderColor: currentColors.border },
            ]}
          >
            <Ionicons name="lock-closed-outline" size={20} color={currentColors.textSecondary} style={styles.inputIcon} />
            <TextInput
              style={[styles.input, { color: currentColors.text }]}
              placeholder={t('password_placeholder')}
              placeholderTextColor={currentColors.textSecondary}
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
              textContentType="password"
              onSubmitEditing={handleLogin}
            />
            <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={styles.eyeButton}>
              <Ionicons
                name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                size={20}
                color={currentColors.textSecondary}
              />
            </TouchableOpacity>
          </View>

          <TouchableOpacity onPress={openForgotModal} style={styles.forgotLink} activeOpacity={0.7}>
            <Text style={[styles.forgotText, { color: currentColors.tint }]}>{t('forgot_password')}</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={[
            styles.loginBtn,
            { backgroundColor: currentColors.tint, shadowColor: currentColors.tint },
            loading && { opacity: 0.7 },
          ]}
          onPress={handleLogin}
          disabled={loading}
          activeOpacity={0.8}
        >
          {loading ? (
            <ActivityIndicator color="#000" />
          ) : (
            <Text style={styles.loginText}>{t('sign_in')}</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.registerLink}
          onPress={() => router.push('/auth/register')}
          activeOpacity={0.6}
        >
          <Text style={[styles.registerText, { color: currentColors.tint, fontFamily: 'Inter_600SemiBold' }]}>
            {t('no_account')}
          </Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Modal: Esqueci Minha Senha */}
      <Modal
        visible={forgotModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setForgotModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: currentColors.surface, borderColor: currentColors.border },
            ]}
          >
            <View style={styles.modalHeader}>
              <View style={[styles.modalIconBadge, { backgroundColor: currentColors.tint + '20' }]}>
                <Ionicons name="key-outline" size={24} color={currentColors.tint} />
              </View>
              <TouchableOpacity onPress={() => setForgotModalVisible(false)} style={{ padding: 6 }}>
                <Ionicons name="close" size={22} color={currentColors.textSecondary} />
              </TouchableOpacity>
            </View>

            <Text style={[styles.modalTitle, { color: currentColors.text }]}>{t('recover_title')}</Text>
            <Text style={[styles.modalDesc, { color: currentColors.textSecondary }]}>
              {t('recover_desc')}
            </Text>

            <View
              style={[
                styles.inputWrapper,
                {
                  backgroundColor: currentColors.background,
                  borderColor: currentColors.border,
                  marginBottom: 20,
                },
              ]}
            >
              <Ionicons name="mail-outline" size={18} color={currentColors.textSecondary} style={styles.inputIcon} />
              <TextInput
                style={[styles.input, { color: currentColors.text }]}
                placeholder={t('email_placeholder')}
                placeholderTextColor={currentColors.textSecondary}
                value={resetEmail}
                onChangeText={setResetEmail}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                autoFocus
              />
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalCancelBtn, { borderColor: currentColors.border }]}
                onPress={() => setForgotModalVisible(false)}
                disabled={resetLoading}
              >
                <Text style={[styles.modalCancelText, { color: currentColors.textSecondary }]}>{t('cancel')}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.modalConfirmBtn,
                  { backgroundColor: currentColors.tint },
                  resetLoading && { opacity: 0.7 },
                ]}
                onPress={handleSendPasswordReset}
                disabled={resetLoading}
              >
                {resetLoading ? (
                  <ActivityIndicator size="small" color="#000" />
                ) : (
                  <Text style={styles.modalConfirmText}>{t('send_link')}</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { flexGrow: 1, padding: 24, justifyContent: 'center' },
  langToggle: { position: 'absolute', top: 50, left: 20, zIndex: 10 },
  themeToggle: { position: 'absolute', top: 50, right: 20, padding: 10, zIndex: 10 },
  logo: { width: 280, height: 95, alignSelf: 'center', resizeMode: 'contain', marginBottom: 10 },
  subtitle: {
    fontSize: 12,
    fontFamily: 'Inter_600SemiBold',
    textAlign: 'center',
    marginBottom: 36,
    letterSpacing: 2.5,
  },
  inputContainer: { gap: 14, marginBottom: 28 },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    height: 56,
  },
  inputIcon: { marginRight: 10 },
  input: {
    flex: 1,
    fontSize: 14,
    fontFamily: 'SpaceGrotesk_400Regular',
    letterSpacing: 0.5,
    height: '100%',
  },
  eyeButton: { padding: 6 },
  forgotLink: { alignSelf: 'flex-end', paddingVertical: 4 },
  forgotText: { fontFamily: 'Inter_600SemiBold', fontSize: 13 },
  loginBtn: {
    padding: 18,
    borderRadius: 10,
    alignItems: 'center',
    shadowOpacity: 0.45,
    shadowRadius: 10,
    elevation: 5,
  },
  loginText: { color: '#000', fontFamily: 'SpaceGrotesk_700Bold', fontSize: 15, letterSpacing: 1.5 },
  registerLink: { marginTop: 26, alignItems: 'center' },
  registerText: { fontFamily: 'Inter_400Regular', fontSize: 14 },

  // Modal styles
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.82)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 400,
    borderRadius: 16,
    borderWidth: 1,
    padding: 24,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalIconBadge: {
    width: 46,
    height: 46,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 20,
    fontFamily: 'SpaceGrotesk_700Bold',
    marginBottom: 8,
    letterSpacing: 0.5,
  },
  modalDesc: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    lineHeight: 20,
    marginBottom: 20,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
  },
  modalCancelBtn: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
  },
  modalCancelText: {
    fontFamily: 'SpaceGrotesk_700Bold',
    fontSize: 12,
    letterSpacing: 1,
  },
  modalConfirmBtn: {
    flex: 1.3,
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalConfirmText: {
    color: '#000',
    fontFamily: 'SpaceGrotesk_700Bold',
    fontSize: 12,
    letterSpacing: 1,
  },
});
