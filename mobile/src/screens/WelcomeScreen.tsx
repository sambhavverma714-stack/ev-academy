import React, { useEffect, useState } from 'react';
import { LayoutChangeEvent, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInUp } from 'react-native-reanimated';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { api } from '../api';
import { Button } from '../components/Button';
import { EvLogo } from '../components/EvLogo';
import { FloatingCard } from '../components/FloatingCard';
import type { AuthStackParamList } from '../navigation/types';
import { colors } from '../theme';

type Props = NativeStackScreenProps<AuthStackParamList, 'Welcome'>;

// Fallback numbers: the same as the seeded catalogue in backend/courseContent.js
// (5 programmes, 27 modules, 80% pass mark). The live API values replace them when reachable.
const FALLBACK = { programmes: 5, modules: 27 };
const PASS_MARK = 80;

export default function WelcomeScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [heroH, setHeroH] = useState(height * 0.55);
  const [stats, setStats] = useState(FALLBACK);

  useEffect(() => {
    let cancelled = false;
    api
      .courses()
      .then(({ courses }) => {
        if (cancelled || !courses?.length) return;
        setStats({
          programmes: courses.length,
          modules: courses.reduce((sum, c) => sum + (c.moduleCount || 0), 0),
        });
      })
      .catch(() => {
        // offline: keep the fallback numbers
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const onHeroLayout = (e: LayoutChangeEvent) => setHeroH(e.nativeEvent.layout.height);
  const usable = Math.max(heroH - insets.top, 300);

  return (
    <View style={styles.root}>
      <StatusBar style="light" />

      {/* Top: blue angled shapes and three floating cards */}
      <View style={styles.hero} onLayout={onHeroLayout}>
        <View style={styles.shapeA} />
        <View style={styles.shapeB} />

        <FloatingCard
          icon="book-open"
          label="Courses"
          value={String(stats.programmes)}
          caption={`programmes · ${stats.modules} modules`}
          rotate={-8}
          position={{ left: 22, top: insets.top + usable * 0.05 }}
          delay={150}
          float={7}
        />
        <FloatingCard
          icon="tool"
          label="Lab sessions"
          value="Hands-on"
          caption="Small cohorts on real EV equipment"
          rotate={8}
          position={{ right: 18, top: insets.top + usable * 0.27 }}
          delay={350}
          float={9}
        />
        <FloatingCard
          icon="award"
          label="Certificates"
          value="Verified"
          caption={`${PASS_MARK}% pass mark · signed ID`}
          rotate={-4}
          position={{ left: 46, top: insets.top + usable * 0.55 }}
          delay={550}
          float={6}
          progress={PASS_MARK / 100}
        />
      </View>

      {/* Bottom: brand, headline, Start */}
      <Animated.View entering={FadeInUp.delay(300).duration(600)} style={[styles.bottom, { paddingBottom: insets.bottom + 18 }]}>
        <EvLogo size={18} />
        <Text style={styles.headline} accessibilityRole="header">
          Learn EV Skills.{'\n'}Get Certified.
        </Text>
        <Text style={styles.sub}>
          High-voltage safety, batteries, charging and drive systems, taught online and in the lab.
        </Text>
        <Button label="Start" onPress={() => navigation.navigate('AuthSheet')} style={{ marginTop: 22 }} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  hero: { flex: 1, overflow: 'hidden' },
  shapeA: {
    position: 'absolute',
    width: 320,
    height: 640,
    right: -70,
    top: -150,
    backgroundColor: colors.primary,
    transform: [{ rotate: '22deg' }],
  },
  shapeB: {
    position: 'absolute',
    width: 230,
    height: 560,
    left: -100,
    top: -130,
    backgroundColor: colors.primaryDark,
    transform: [{ rotate: '-20deg' }],
  },
  bottom: { paddingHorizontal: 24, paddingTop: 22 },
  headline: {
    marginTop: 16,
    color: colors.text,
    fontSize: 32,
    lineHeight: 38,
    fontWeight: '700',
    letterSpacing: -0.8,
  },
  sub: { marginTop: 10, color: colors.muted, fontSize: 14, lineHeight: 20 },
});
