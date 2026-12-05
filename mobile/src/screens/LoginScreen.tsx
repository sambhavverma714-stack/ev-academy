import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { api, ApiError } from '../api';
import { Button } from '../components/Button';
import type { AuthStackParamList } from '../navigation/types';
import { colors, radius } from '../theme';

type Props = NativeStackScreenProps<AuthStackParamList, 'Login'>;

const EMAIL_RE = /^\S+@\S+\.\S+$/; // same rule as the backend

export default function LoginScreen({ navigation, route }: Props) {
  const insets = useSafeAreaInsets();
  const mode = route.params?.mode ?? 'login'; // deep links may not say which one
  const [email, setEmail] = useState('');
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState('');

  const clean = email.trim().toLowerCase();
  const valid = EMAIL_RE.test(clean);
  const showError = touched && !valid;

  const submit = async () => {
    setTouched(true);
    setServerError('');
    if (!valid) return;
    setBusy(true);
    try {
      const res = await api.sendOtp(clean);
      navigation.navigate('Verify', { email: clean, mode, resendIn: res.resendIn });
    } catch (err) {
      const e = err as ApiError;
      if (e.status === 429 && e.data?.retryAfter) {
        // A code was sent a moment ago: go straight to the code screen
        navigation.navigate('Verify', { email: clean, mode, resendIn: e.data.retryAfter });
      } else {
        setServerError(e.message || 'Could not send the code. Please try again.');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.root, { paddingTop: insets.top + 8 }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <StatusBar style="light" />
      <View style={styles.topBar}>
        <Pressable
          onPress={() => (navigation.canGoBack() ? navigation.goBack() : navigation.navigate('Welcome'))}
          hitSlop={14}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Feather name="arrow-left" size={24} color={colors.text} />
        </Pressable>
      </View>

      <View style={styles.content}>
        <Text style={styles.title} accessibilityRole="header">
          {mode === 'signup' ? 'Sign up' : 'Login'}
        </Text>
        <Text style={styles.sub}>
          Enter your email address and we will send you a 4-digit code.
          {mode === 'signup' ? ' A new EV Academy account is created the first time you verify.' : ''}
        </Text>

        <View style={[styles.inputWrap, showError && { borderColor: colors.danger }]}>
          <Feather name="mail" size={18} color={colors.muted} />
          <TextInput
            value={email}
            onChangeText={(t) => {
              setEmail(t);
              setServerError('');
            }}
            onBlur={() => setTouched(true)}
            onSubmitEditing={submit}
            placeholder="Enter your email address"
            placeholderTextColor={colors.muted}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            textContentType="emailAddress"
            returnKeyType="send"
            autoFocus
            style={styles.input}
            accessibilityLabel="Email address"
          />
        </View>
        {showError && <Text style={styles.error}>Please enter a valid email address.</Text>}
        {!!serverError && <Text style={styles.error}>{serverError}</Text>}
      </View>

      <View style={[styles.bottom, { paddingBottom: insets.bottom + 16 }]}>
        <Button label="Send me the code" onPress={submit} loading={busy} disabled={!valid && touched} />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  topBar: { paddingHorizontal: 22, height: 44, justifyContent: 'center' },
  content: { flex: 1, paddingHorizontal: 24, paddingTop: 18 },
  title: { color: colors.text, fontSize: 28, fontWeight: '700', letterSpacing: -0.6 },
  sub: { marginTop: 10, color: colors.muted, fontSize: 14, lineHeight: 20 },
  inputWrap: {
    marginTop: 26,
    height: 54,
    borderRadius: radius.input,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  input: { flex: 1, color: colors.text, fontSize: 15, height: '100%' },
  error: { marginTop: 10, marginLeft: 6, color: colors.danger, fontSize: 13 },
  bottom: { paddingHorizontal: 24, paddingTop: 10 },
});
