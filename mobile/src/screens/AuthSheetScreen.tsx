import React, { useEffect } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { AntDesign } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Button } from '../components/Button';
import { EvLogo } from '../components/EvLogo';
import type { AuthStackParamList } from '../navigation/types';
import { colors, radius } from '../theme';

type Props = NativeStackScreenProps<AuthStackParamList, 'AuthSheet'>;

// Transparent modal: the Welcome screen stays visible underneath, dimmed.
export default function AuthSheetScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const slide = useSharedValue(1); // 1 = off screen, 0 = in place
  const dim = useSharedValue(0);

  useEffect(() => {
    slide.value = withTiming(0, { duration: 320, easing: Easing.out(Easing.cubic) });
    dim.value = withTiming(1, { duration: 280 });
  }, [slide, dim]);

  const sheetStyle = useAnimatedStyle(() => ({ transform: [{ translateY: slide.value * 420 }] }));
  const backdropStyle = useAnimatedStyle(() => ({ opacity: dim.value }));

  const close = () => navigation.goBack();
  // replace() so that "back" from the next screen returns to Welcome
  const go = (mode: 'signup' | 'login') => navigation.replace('Login', { mode });

  const google = () =>
    Alert.alert('Coming soon', 'Google sign-in is not available yet. Please continue with your email.');

  return (
    <View style={styles.root}>
      <Animated.View style={[StyleSheet.absoluteFill, styles.backdrop, backdropStyle]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={close} accessibilityLabel="Close" />
      </Animated.View>

      <Animated.View style={[styles.sheet, { paddingBottom: insets.bottom + 18 }, sheetStyle]}>
        <View style={styles.handle} />
        <View style={styles.logo}>
          <EvLogo dark size={20} />
        </View>

        <Button label="Sign up" onPress={() => go('signup')} />
        <Button label="Login" variant="outlineLight" onPress={() => go('login')} style={{ marginTop: 12 }} />

        <View style={styles.dividerRow}>
          <View style={styles.line} />
          <Text style={styles.or}>or</Text>
          <View style={styles.line} />
        </View>

        <Button
          label="Continue with Google"
          variant="outlineLight"
          onPress={google}
          icon={<AntDesign name="google" size={18} color="#DB4437" />}
        />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { backgroundColor: 'rgba(0,0,0,0.62)' },
  sheet: {
    backgroundColor: '#fff',
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    paddingHorizontal: 22,
    paddingTop: 10,
  },
  handle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: '#D9D9E0' },
  logo: { alignItems: 'center', marginVertical: 22 },
  dividerRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginVertical: 18 },
  line: { flex: 1, height: 1, backgroundColor: '#E4E4EA' },
  or: { color: colors.cardMuted, fontSize: 13 },
});
