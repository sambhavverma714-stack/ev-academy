import React, { useEffect } from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';
import { Feather } from '@expo/vector-icons';
import Animated, {
  Easing,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { colors, radius } from '../theme';

interface Props {
  icon: React.ComponentProps<typeof Feather>['name'];
  label: string;
  value: string;
  caption: string;
  rotate: number; // degrees
  position: ViewStyle; // absolute top/left/right
  delay?: number;
  float?: number; // distance of the up/down drift
  progress?: number; // 0..1, optional bar under the caption
}

// A white card that tilts slightly and drifts up and down.
export function FloatingCard({ icon, label, value, caption, rotate, position, delay = 0, float = 7, progress }: Props) {
  const y = useSharedValue(0);

  useEffect(() => {
    const ease = Easing.inOut(Easing.sin);
    y.value = withDelay(
      delay,
      withRepeat(
        withSequence(
          withTiming(-float, { duration: 2300, easing: ease }),
          withTiming(float, { duration: 2300, easing: ease })
        ),
        -1,
        true
      )
    );
  }, [delay, float, y]);

  const drift = useAnimatedStyle(() => ({
    transform: [{ translateY: y.value }, { rotate: `${rotate}deg` }],
  }));

  return (
    // The outer view plays the entrance; the inner one floats (kept separate so they don't clash)
    <Animated.View
      entering={FadeInDown.delay(delay).duration(600)}
      style={[styles.outer, position]}
      accessible
      accessibilityLabel={`${label}: ${value}. ${caption}`}
    >
      <Animated.View style={[styles.card, drift]}>
        <View style={styles.head}>
          <View style={styles.iconWrap}>
            <Feather name={icon} size={13} color={colors.cardText} />
          </View>
          <Text style={styles.label}>{label}</Text>
        </View>
        <Text style={styles.value} numberOfLines={1} adjustsFontSizeToFit>
          {value}
        </Text>
        <Text style={styles.caption}>{caption}</Text>
        {progress !== undefined && (
          <View style={styles.track}>
            <View style={[styles.fill, { width: `${Math.round(progress * 100)}%` }]} />
          </View>
        )}
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  outer: { position: 'absolute', width: 160 },
  card: {
    backgroundColor: colors.cardBg,
    borderRadius: radius.card,
    padding: 14,
    shadowColor: '#000',
    shadowOpacity: 0.28,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 10,
  },
  head: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  iconWrap: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#F0F0F4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { fontSize: 12, fontWeight: '600', color: colors.cardText },
  value: { marginTop: 12, fontSize: 28, fontWeight: '700', letterSpacing: -0.5, color: colors.cardText },
  caption: { marginTop: 3, fontSize: 11, lineHeight: 15, color: colors.cardMuted },
  track: { marginTop: 10, height: 6, borderRadius: 3, backgroundColor: '#E6E6EC', overflow: 'hidden' },
  fill: { height: 6, borderRadius: 3, backgroundColor: colors.primary },
});
