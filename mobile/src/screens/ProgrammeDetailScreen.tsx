import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { api, ApiError, CoursePreview } from '../api';
import { Button } from '../components/Button';
import type { ProgrammesStackParamList } from '../navigation/types';
import { colors, radius } from '../theme';

type Props = NativeStackScreenProps<ProgrammesStackParamList, 'ProgrammeDetail'>;

const SITE_URL = (process.env.EXPO_PUBLIC_SITE_URL || '').replace(/\/+$/, '');

function formatPrice(price: number) {
  if (!price) return 'Free';
  return `₹${price.toLocaleString('en-IN')}`;
}

export default function ProgrammeDetailScreen({ navigation, route }: Props) {
  const insets = useSafeAreaInsets();
  const { id } = route.params;
  const [course, setCourse] = useState<CoursePreview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.coursePreview(id);
      setCourse(res.course);
    } catch (err) {
      const e = err as ApiError;
      setError(e.message || 'Could not load this programme.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const openCourseWebsite = () => {
    if (!SITE_URL || !course) return;
    Linking.openURL(`${SITE_URL}/courses/${encodeURIComponent(course.id)}`);
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top + 8 }]}>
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
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} />
          <Text style={styles.muted}>Loading programme…</Text>
        </View>
      ) : error || !course ? (
        <View style={styles.center}>
          <Feather name="alert-circle" size={28} color={colors.muted} />
          <Text style={styles.errorTitle}>Could not load programme</Text>
          <Text style={styles.muted}>{error || 'This programme could not be found.'}</Text>
          <Pressable style={styles.retry} onPress={load} accessibilityRole="button">
            <Text style={styles.retryText}>Try again</Text>
          </Pressable>
        </View>
      ) : (
        <>
          <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
            <View style={styles.levelBadge}>
              <Text style={styles.levelText}>{course.level}</Text>
            </View>
            <Text style={styles.title}>{course.title}</Text>
            <Text style={styles.description}>{course.description}</Text>

            <View style={styles.statsRow}>
              <View style={styles.statCard}>
                <Feather name="clock" size={16} color={colors.primary} />
                <Text style={styles.statValue}>{course.hours} hours</Text>
                <Text style={styles.statLabel}>Duration</Text>
              </View>
              <View style={styles.statCard}>
                <Feather name="layers" size={16} color={colors.primary} />
                <Text style={styles.statValue}>{course.modules.length}</Text>
                <Text style={styles.statLabel}>{course.modules.length === 1 ? 'Module' : 'Modules'}</Text>
              </View>
              <View style={styles.statCard}>
                <Feather name="tag" size={16} color={colors.primary} />
                <Text style={styles.statValue}>{formatPrice(course.price)}</Text>
                <Text style={styles.statLabel}>Price</Text>
              </View>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Modules</Text>
              {course.modules.length === 0 ? (
                <Text style={styles.mutedLeft}>Module details are not available yet.</Text>
              ) : (
                course.modules.map((m, i) => (
                  <View key={m.id} style={styles.moduleRow}>
                    <View style={styles.moduleIndex}>
                      <Text style={styles.moduleIndexText}>{i + 1}</Text>
                    </View>
                    <Text style={styles.moduleTitle}>{m.title}</Text>
                  </View>
                ))
              )}
            </View>
          </ScrollView>

          {SITE_URL ? (
            <View style={[styles.bottom, { paddingBottom: insets.bottom + 16 }]}>
              <Button label="Enrol on the website" onPress={openCourseWebsite} />
            </View>
          ) : null}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  topBar: { paddingHorizontal: 20, height: 44, justifyContent: 'center' },
  content: { paddingHorizontal: 20, paddingBottom: 20 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32, gap: 10 },
  muted: { color: colors.muted, fontSize: 14, textAlign: 'center', lineHeight: 20 },
  mutedLeft: { color: colors.muted, fontSize: 14, lineHeight: 20 },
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
  levelBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(31,79,255,0.14)',
    marginTop: 8,
  },
  levelText: { color: colors.primary, fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 },
  title: { marginTop: 14, color: colors.text, fontSize: 28, fontWeight: '700', letterSpacing: -0.6, lineHeight: 34 },
  description: { marginTop: 12, color: colors.muted, fontSize: 15, lineHeight: 22 },
  statsRow: { flexDirection: 'row', gap: 10, marginTop: 22 },
  statCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.box,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    alignItems: 'center',
    gap: 6,
  },
  statValue: { color: colors.text, fontSize: 14, fontWeight: '700', textAlign: 'center' },
  statLabel: { color: colors.muted, fontSize: 11, textAlign: 'center' },
  section: { marginTop: 28 },
  sectionTitle: { color: colors.text, fontSize: 18, fontWeight: '700', marginBottom: 14 },
  moduleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  moduleIndex: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(31,79,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  moduleIndexText: { color: colors.primary, fontSize: 12, fontWeight: '700' },
  moduleTitle: { flex: 1, color: colors.text, fontSize: 14, lineHeight: 20 },
  bottom: { paddingHorizontal: 20, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.bg },
});
