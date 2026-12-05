import React, { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { api, ApiError } from '../api';
import { useAuth } from '../auth/AuthContext';
import { Button } from '../components/Button';
import { OTP_LENGTH, OtpInput } from '../components/OtpInput';
import type { AuthStackParamList } from '../navigation/types';
import { colors } from '../theme';

type Props = NativeStackScreenProps<AuthStackParamList, 'Verify'>;

const EMPTY = Array(OTP_LENGTH).fill('') as string[];
const formatTime = (s: number) => `0:${String(s).padStart(2, '0')}`;

export default function VerifyScreen({ navigation, route }: Props) {
  const insets = useSafeAreaInsets();
  const { signIn } = useAuth();
  const { email, resendIn } = route.params;

  const [digits, setDigits] = useState<string[]>(EMPTY);
  const [seconds, setSeconds] = useState(resendIn || 30);
  const [busy, setBusy] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  // 30-second resend timer
  useEffect(() => {
    if (seconds <= 0) return;
    const t = setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [seconds]);

  const code = digits.join('');
  const complete = code.length === OTP_LENGTH;

  const verify = async () => {
    if (!complete || busy) return;
    setBusy(true);
    setError('');
    setInfo('');
    try {
      const res = await api.verifyOtp(email, code);
      // Saves the JWT in expo-secure-store; the navigator then switches to Home
      await signIn(res.token, res.user);
    } catch (err) {
      const e = err as ApiError;
      let message = e.message || 'Could not verify the code. Please try again.';
      if (e.status === 400 && typeof e.data?.attemptsLeft === 'number') {
        message += ` (${e.data.attemptsLeft} ${e.data.attemptsLeft === 1 ? 'try' : 'tries'} left)`;
      }
      setError(message);
      setDigits(EMPTY);
      setBusy(false);
    }
  };

  const resend = async () => {
    if (seconds > 0 || resending) return;
    setResending(true);
    setError('');
    setInfo('');
    try {
      const res = await api.sendOtp(email);
      setSeconds(res.resendIn || 30);
      setDigits(EMPTY);
      setInfo('A new code is on its way.');
    } catch (err) {
      const e = err as ApiError;
      if (e.status === 429 && e.data?.retryAfter) setSeconds(e.data.retryAfter);
      setError(e.message || 'Could not send a new code.');
    } finally {
      setResending(false);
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
          onPress={() => navigation.goBack()}
          hitSlop={14}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Feather name="arrow-left" size={24} color={colors.text} />
        </Pressable>

        <Pressable
          onPress={resend}
          disabled={seconds > 0 || resending}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel={seconds > 0 ? `Resend available in ${seconds} seconds` : 'Resend code'}
        >
          <Text style={[styles.resend, (seconds > 0 || resending) && { color: colors.muted }]}>
            {seconds > 0 ? `Resend in ${formatTime(seconds)}` : resending ? 'Sending…' : 'Resend'}
          </Text>
        </Pressable>
      </View>

      <View style={styles.content}>
        <Text style={styles.title} accessibilityRole="header">
          Verification Code
        </Text>
        <Text style={styles.sub}>
          We sent a 4-digit code to <Text style={styles.email}>{email}</Text>. It works for 5 minutes.
        </Text>

        <View style={{ marginTop: 28 }}>
          <OtpInput value={digits} onChange={setDigits} hasError={!!error} />
        </View>
        {!!error && <Text style={styles.error}>{error}</Text>}
        {!!info && !error && <Text style={styles.info}>{info}</Text>}
      </View>

      <View style={[styles.bottom, { paddingBottom: insets.bottom + 16 }]}>
        <Button label="Verify" onPress={verify} loading={busy} disabled={!complete} />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  topBar: {
    paddingHorizontal: 22,
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  resend: { color: colors.primary, fontSize: 13, fontWeight: '600' },
  content: { flex: 1, paddingHorizontal: 24, paddingTop: 18 },
  title: { color: colors.text, fontSize: 28, fontWeight: '700', letterSpacing: -0.6 },
  sub: { marginTop: 10, color: colors.muted, fontSize: 14, lineHeight: 20 },
  email: { color: colors.text },
  error: { marginTop: 14, color: colors.danger, fontSize: 13 },
  info: { marginTop: 14, color: colors.success, fontSize: 13 },
  bottom: { paddingHorizontal: 24, paddingTop: 10 },
});
