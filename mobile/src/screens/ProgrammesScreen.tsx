import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { api, ApiError, CourseSummary } from '../api';
import { EvLogo } from '../components/EvLogo';
import type { ProgrammesStackParamList } from '../navigation/types';
import { colors, radius } from '../theme';

type Props = NativeStackScreenProps<ProgrammesStackParamList, 'ProgrammeList'>;

function formatPrice(price: number) {
  if (!price) return 'Free';
  return `₹${price.toLocaleString('en-IN')}`;
}

export default function ProgrammesScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const [courses, setCourses] = useState<CourseSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError('');
    try {
      const res = await api.courses();
      setCourses(res.courses || []);
    } catch (err) {
      const e = err as ApiError;
      setError(e.message || 'Could not load programmes.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <View style={[styles.root, { paddingTop: insets.top + 12 }]}>
      <StatusBar style="light" />
      <View style={styles.header}>
        <EvLogo size={16} />
        <Text style={styles.title}>Programmes</Text>
        <Text style={styles.sub}>EV training programmes from the academy.</Text>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} />
          <Text style={styles.muted}>Loading programmes…</Text>
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Feather name="wifi-off" size={28} color={colors.muted} />
          <Text style={styles.errorTitle}>Could not load programmes</Text>
          <Text style={styles.muted}>{error}</Text>
          <Pressable style={styles.retry} onPress={() => load()} accessibilityRole="button">
            <Text style={styles.retryText}>Try again</Text>
          </Pressable>
        </View>
      ) : courses.length === 0 ? (
        <View style={styles.center}>
          <Feather name="book-open" size={28} color={colors.muted} />
          <Text style={styles.errorTitle}>No programmes yet</Text>
          <Text style={styles.muted}>Check back when programmes are available.</Text>
        </View>
      ) : (
        <FlatList
          data={courses}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 24, gap: 14 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load(true)} tintColor={colors.primary} />}
          renderItem={({ item }) => (
            <Pressable
              style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
              onPress={() => navigation.navigate('ProgrammeDetail', { id: item.id })}
              accessibilityRole="button"
              accessibilityLabel={`${item.title}, ${item.level}, ${item.hours} hours`}
            >
              <View style={styles.cardTop}>
                <View style={styles.levelBadge}>
                  <Text style={styles.levelText}>{item.level}</Text>
                </View>
                <Text style={styles.price}>{formatPrice(item.price)}</Text>
              </View>
              <Text style={styles.cardTitle}>{item.title}</Text>
              <View style={styles.metaRow}>
                <View style={styles.metaItem}>
                  <Feather name="clock" size={13} color={colors.muted} />
                  <Text style={styles.metaText}>{item.hours} hours</Text>
                </View>
                <View style={styles.metaItem}>
                  <Feather name="layers" size={13} color={colors.muted} />
                  <Text style={styles.metaText}>
                    {item.moduleCount} {item.moduleCount === 1 ? 'module' : 'modules'}
                  </Text>
                </View>
              </View>
              <View style={styles.cardFooter}>
                <Text style={styles.viewText}>View details</Text>
                <Feather name="arrow-right" size={16} color={colors.primary} />
              </View>
            </Pressable>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  header: { paddingHorizontal: 20, paddingBottom: 16 },
  title: { marginTop: 18, color: colors.text, fontSize: 28, fontWeight: '700', letterSpacing: -0.6 },
  sub: { marginTop: 6, color: colors.muted, fontSize: 14, lineHeight: 20 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32, gap: 10 },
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
    padding: 18,
  },
  cardPressed: { opacity: 0.85, transform: [{ scale: 0.995 }] },
  cardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  levelBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(31,79,255,0.14)',
  },
  levelText: { color: colors.primary, fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 },
  price: { color: colors.text, fontSize: 14, fontWeight: '600' },
  cardTitle: { color: colors.text, fontSize: 18, fontWeight: '700', lineHeight: 24, letterSpacing: -0.2 },
  metaRow: { flexDirection: 'row', gap: 16, marginTop: 12 },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  metaText: { color: colors.muted, fontSize: 13 },
  cardFooter: {
    marginTop: 16,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  viewText: { color: colors.primary, fontSize: 14, fontWeight: '600' },
});
