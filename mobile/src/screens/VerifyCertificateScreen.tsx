import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api, ApiError, CertificateVerifyResult } from '../api';
import { Button } from '../components/Button';
import { EvLogo } from '../components/EvLogo';
import { colors, radius } from '../theme';

function formatDate(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
}

export default function VerifyCertificateScreen() {
  const insets = useSafeAreaInsets();
  const [certId, setCertId] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<CertificateVerifyResult | null>(null);

  const submit = async () => {
    const id = certId.trim();
    if (!id) {
      setError('Enter a certificate ID.');
      setResult(null);
      return;
    }
    setBusy(true);
    setError('');
    setResult(null);
    try {
      const res = await api.verifyCertificate(id);
      setResult(res);
    } catch (err) {
      const e = err as ApiError;
      if (e.status === 404 && e.data) {
        setResult(e.data as CertificateVerifyResult);
      } else {
        setError(e.message || 'Could not verify this certificate.');
      }
    } finally {
      setBusy(false);
    }
  };

  const cert = result?.certificate;
  const isValid = !!result?.valid;
  const isRevoked = !!result?.revoked || !!cert?.revoked;

  return (
    <KeyboardAvoidingView
      style={[styles.root, { paddingTop: insets.top + 12 }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <EvLogo size={16} />
        <Text style={styles.title}>Verify certificate</Text>
        <Text style={styles.sub}>Enter a certificate ID to check whether it is genuine and valid.</Text>

        <View style={styles.inputWrap}>
          <Feather name="award" size={18} color={colors.muted} />
          <TextInput
            value={certId}
            onChangeText={(t) => {
              setCertId(t);
              setError('');
            }}
            placeholder="Certificate ID"
            placeholderTextColor={colors.muted}
            autoCapitalize="characters"
            autoCorrect={false}
            returnKeyType="search"
            onSubmitEditing={submit}
            style={styles.input}
            accessibilityLabel="Certificate ID"
          />
        </View>
        {!!error && <Text style={styles.errorText}>{error}</Text>}

        <View style={{ marginTop: 16 }}>
          <Button label="Verify" onPress={submit} loading={busy} disabled={!certId.trim()} />
        </View>

        {result && !cert && (
          <View style={styles.resultCard}>
            <View style={[styles.statusIcon, { backgroundColor: 'rgba(255,107,107,0.14)' }]}>
              <Feather name="x-circle" size={22} color={colors.danger} />
            </View>
            <Text style={styles.resultTitle}>Certificate not found</Text>
            <Text style={styles.resultMsg}>{result.error || result.message || 'No certificate found with this ID.'}</Text>
          </View>
        )}

        {cert && (
          <View style={styles.resultCard}>
            <View
              style={[
                styles.statusIcon,
                { backgroundColor: isValid ? 'rgba(47,208,122,0.14)' : 'rgba(255,107,107,0.14)' },
              ]}
            >
              <Feather
                name={isValid ? 'check-circle' : 'x-circle'}
                size={22}
                color={isValid ? colors.success : colors.danger}
              />
            </View>
            <Text style={styles.resultTitle}>{isValid ? 'Valid certificate' : isRevoked ? 'Revoked certificate' : 'Certificate not valid'}</Text>
            <Text style={styles.resultMsg}>{result.message || ''}</Text>

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Holder</Text>
              <Text style={styles.detailValue}>{cert.userName}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Programme</Text>
              <Text style={styles.detailValue}>{cert.courseTitle}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Issue date</Text>
              <Text style={styles.detailValue}>{formatDate(cert.issuedAt)}</Text>
            </View>
            <View style={[styles.detailRow, { borderBottomWidth: 0, paddingBottom: 0 }]}>
              <Text style={styles.detailLabel}>Status</Text>
              <Text style={[styles.detailValue, { color: isValid ? colors.success : colors.danger }]}>
                {isValid ? 'Valid' : isRevoked ? 'Revoked' : 'Invalid'}
              </Text>
            </View>
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { paddingHorizontal: 20, paddingBottom: 32 },
  title: { marginTop: 18, color: colors.text, fontSize: 28, fontWeight: '700', letterSpacing: -0.6 },
  sub: { marginTop: 6, color: colors.muted, fontSize: 14, lineHeight: 20 },
  inputWrap: {
    marginTop: 24,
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
  errorText: { marginTop: 10, marginLeft: 6, color: colors.danger, fontSize: 13 },
  resultCard: {
    marginTop: 24,
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 20,
  },
  statusIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  resultTitle: { color: colors.text, fontSize: 18, fontWeight: '700' },
  resultMsg: { marginTop: 6, color: colors.muted, fontSize: 14, lineHeight: 20, marginBottom: 8 },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  detailLabel: { color: colors.muted, fontSize: 13 },
  detailValue: { flex: 1, color: colors.text, fontSize: 13, fontWeight: '600', textAlign: 'right' },
});
