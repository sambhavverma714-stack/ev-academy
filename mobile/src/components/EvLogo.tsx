import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { colors } from '../theme';

// EV Academy wordmark: a blue bolt badge and the name.
export function EvLogo({ dark = false, size = 20 }: { dark?: boolean; size?: number }) {
  return (
    <View style={styles.row} accessibilityRole="header" accessibilityLabel="EV Academy">
      <View style={[styles.badge, { width: size + 8, height: size + 8, borderRadius: (size + 8) / 2 }]}>
        <Feather name="zap" size={size * 0.7} color="#fff" />
      </View>
      <Text style={[styles.name, { fontSize: size, color: dark ? colors.cardText : colors.text }]}>
        EV Academy
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  badge: { backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  name: { fontWeight: '700', letterSpacing: -0.3 },
});
