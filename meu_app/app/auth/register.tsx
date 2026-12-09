import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { auth } from '@/src/services/FirebaseConfig';
import { saveUserPreferences } from '@/src/services/FirebaseDB';
import { useAppContext } from '@/src/contexts/AppContext';
import { getFriendlyFirebaseAuthError, isValidEmail } from '@/src/services/FirebaseAuthErrors';
import { Ionicons } from '@expo/vector-icons';

export default function RegisterScreen() {
  const router = useRouter();
  const { activePalette: currentColors } = useAppContext();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !isValidEmail(trimmedEmail)) {
      Alert.alert('E-mail Inválido', 'Informe um endereço de e-mail válido.');
      return;
    }
    if (password.length < 6) {
      Alert.alert('Senha Curta', 'A senha deve conter pelo menos 6 caracteres.');
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert('Senhas Divergentes', 'A confirmação de senha não coincide com a senha digitada.');
      return;
    }

    setLoading(true);
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, trimmedEmail, password);
      await saveUserPreferences(userCredential.user.uid, {
        app_theme: 'red',
        disguise_mode: 'none',
        user_plan: 'FREE',
        recovery_email: trimmedEmail,
      });
    } catch (error: any) {
      Alert.alert('Falha no Cadastro', getFriendlyFirebaseAuthError(error));
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: currentColors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.title, { color: currentColors.text }]}>NOVA CONTA</Text>
        <Text style={[styles.subtitle, { color: currentColors.tint }]}>CRIAR CREDENCIAIS DE ACESSO</Text>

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
              placeholder="SEU E-MAIL"
              placeholderTextColor={currentColors.textSecondary}
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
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
              placeholder="SENHA (MÍN. 6 CARACTERES)"
              placeholderTextColor={currentColors.textSecondary}
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
            />
            <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={styles.eyeButton}>
              <Ionicons
                name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                size={20}
                color={currentColors.textSecondary}
              />
            </TouchableOpacity>
          </View>

          <View
            style={[
              styles.inputWrapper,
              { backgroundColor: currentColors.surface, borderColor: currentColors.border },
            ]}
          >
            <Ionicons name="shield-checkmark-outline" size={20} color={currentColors.textSecondary} style={styles.inputIcon} />
            <TextInput
              style={[styles.input, { color: currentColors.text }]}
              placeholder="CONFIRMAR SENHA"
              placeholderTextColor={currentColors.textSecondary}
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry={!showPassword}
              onSubmitEditing={handleRegister}
            />
          </View>
        </View>

        <TouchableOpacity
          style={[
            styles.loginBtn,
            { backgroundColor: currentColors.tint, shadowColor: currentColors.tint },
            loading && { opacity: 0.7 },
          ]}
          onPress={handleRegister}
          disabled={loading}
          activeOpacity={0.8}
        >
          {loading ? (
            <ActivityIndicator color="#000" />
          ) : (
            <Text style={styles.loginText}>CRIAR CONTA</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity style={styles.registerLink} onPress={() => router.back()} activeOpacity={0.6}>
          <Text style={[styles.registerText, { color: currentColors.textSecondary }]}>
            Já possui uma conta?{' '}
            <Text style={{ color: currentColors.tint, fontFamily: 'Inter_600SemiBold' }}>Entrar</Text>
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { flexGrow: 1, padding: 24, justifyContent: 'center' },
  title: { fontSize: 32, fontFamily: 'SpaceGrotesk_700Bold', textAlign: 'center', letterSpacing: 2 },
  subtitle: {
    fontSize: 12,
    fontFamily: 'Inter_600SemiBold',
    textAlign: 'center',
    marginBottom: 36,
    letterSpacing: 2,
    marginTop: 6,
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
  input: { flex: 1, fontSize: 14, fontFamily: 'SpaceGrotesk_400Regular', letterSpacing: 0.5, height: '100%' },
  eyeButton: { padding: 6 },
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
});
