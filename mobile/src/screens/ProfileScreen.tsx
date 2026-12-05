import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api, ApiError, User } from '../api';
import { useAuth } from '../auth/AuthContext';
import { Button } from '../components/Button';
import { EvLogo } from '../components/EvLogo';
import { colors, radius } from '../theme';

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const { token, user: cachedUser, signOut } = useAuth();
  const [user, setUser] = useState<User | null>(cachedUser);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!token) {
      await signOut();
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await api.me(token);
      setUser(res.user);
    } catch (err) {
      const e = err as ApiError;
      if (e.status === 401) {
        await signOut();
        return;
      }
      setError(e.message || 'Could not load your profile.');
    } finally {
      setLoading(false);
    }
  }, [signOut, token]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <View style={[styles.root, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 16 }]}>
      <StatusBar style="light" />
      <View style={styles.header}>
        <EvLogo size={16} />
        <Text style={styles.title}>Profile</Text>
        <Text style={styles.sub}>Your EV Academy account.</Text>
      </View>

      <View style={styles.body}>
        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator color={colors.primary} />
            <Text style={styles.muted}>Loading profile…</Text>
          </View>
        ) : error ? (
          <View style={styles.center}>
            <Feather name="wifi-off" size={28} color={colors.muted} />
            <Text style={styles.errorTitle}>Could not load profile</Text>
            <Text style={styles.muted}>{error}</Text>
            <Pressable style={styles.retry} onPress={load} accessibilityRole="button">
              <Text style={styles.retryText}>Try again</Text>
            </Pressable>
          </View>
        ) : user ? (
          <View style={styles.card}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{(user.name || user.email || '?').charAt(0).toUpperCase()}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Name</Text>
              <Text style={styles.value}>{user.name}</Text>
            </View>
            <View style={[styles.row, { borderBottomWidth: 0, paddingBottom: 0 }]}>
              <Text style={styles.label}>Email</Text>
              <Text style={styles.value}>{user.email}</Text>
            </View>
          </View>
        ) : (
          <View style={styles.center}>
            <Text style={styles.muted}>No profile information available.</Text>
            <Pressable style={styles.retry} onPress={load} accessibilityRole="button">
              <Text style={styles.retryText}>Try again</Text>
            </Pressable>
          </View>
        )}
      </View>

      <View style={styles.footer}>
        <Button label="Sign out" variant="outline" onPress={signOut} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  header: { paddingHorizontal: 20 },
  title: { marginTop: 18, color: colors.text, fontSize: 28, fontWeight: '700', letterSpacing: -0.6 },
  sub: { marginTop: 6, color: colors.muted, fontSize: 14, lineHeight: 20 },
  body: { flex: 1, paddingHorizontal: 20, paddingTop: 24 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 },
  muted: { color: colors.muted, fontSize: 14, textAlign: 'center', lineHeight: 20 },
  errorTitle: { color: colors.text, fontSize: 17, fontWeight: '600', textAlign: 'center' },
  retry: {
    marginTop: 6,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: radius.button,
    borderWidth: 1,
    borderColor: colors.border,
  },
  retryText: { color: colors.text, fontSize: 14, fontWeight: '600' },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 20,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  avatarText: { color: '#fff', fontSize: 22, fontWeight: '700' },
  row: {
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: 4,
  },
  label: { color: colors.muted, fontSize: 12, textTransform: 'uppercase', letterSpacing: 0.6 },
  value: { color: colors.text, fontSize: 15, fontWeight: '500' },
  footer: { paddingHorizontal: 20, paddingTop: 12 },
});
