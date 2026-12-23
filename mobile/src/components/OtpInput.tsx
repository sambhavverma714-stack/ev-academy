import React, { useEffect, useRef } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import type { TextInputKeyPressEvent } from 'react-native';
import { colors, radius } from '../theme';

interface Props {
  value: string[]; // always LENGTH entries, '' for empty
  onChange: (next: string[]) => void;
  hasError?: boolean;
  autoFocus?: boolean;
}

export const OTP_LENGTH = 4;

// Four boxes with auto-advance, backspace-to-previous and paste support.
export function OtpInput({ value, onChange, hasError, autoFocus = true }: Props) {
  const refs = useRef<Array<React.ComponentRef<typeof TextInput> | null>>([]);

  useEffect(() => {
    if (autoFocus) {
      const t = setTimeout(() => refs.current[0]?.focus(), 300);
      return () => clearTimeout(t);
    }
  }, [autoFocus]);

  const focus = (i: number) => refs.current[Math.max(0, Math.min(OTP_LENGTH - 1, i))]?.focus();

  const handleChange = (index: number, text: string) => {
    const digits = text.replace(/\D/g, '');
    const next = [...value];

    if (digits.length === 0) {
      next[index] = '';
      onChange(next);
      return;
    }

    // Typing over a filled box gives two characters: keep the new one
    if (digits.length === 2 && value[index]) {
      const fresh = digits[0] === value[index] ? digits[1] : digits[0];
      next[index] = fresh;
      onChange(next);
      focus(index + 1);
      return;
    }

    if (digits.length === 1) {
      next[index] = digits;
      onChange(next);
      if (index < OTP_LENGTH - 1) focus(index + 1);
      else refs.current[index]?.blur();
      return;
    }

    // Paste (or one-time-code autofill): spread the digits across the boxes.
    // A full code always starts at the first box.
    const start = digits.length >= OTP_LENGTH ? 0 : index;
    digits
      .slice(0, OTP_LENGTH - start)
      .split('')
      .forEach((d, i) => {
        next[start + i] = d;
      });
    onChange(next);
    const last = Math.min(start + digits.length, OTP_LENGTH) - 1;
    if (last >= OTP_LENGTH - 1) refs.current[OTP_LENGTH - 1]?.blur();
    else focus(last + 1);
  };

  const handleKeyPress = (index: number, e: TextInputKeyPressEvent) => {
    if (e.nativeEvent.key === 'Backspace' && !value[index] && index > 0) {
      const next = [...value];
      next[index - 1] = '';
      onChange(next);
      focus(index - 1);
    }
  };

  return (
    <View style={styles.row}>
      {Array.from({ length: OTP_LENGTH }).map((_, i) => (
        <TextInput
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          value={value[i]}
          onChangeText={(t) => handleChange(i, t)}
          onKeyPress={(e) => handleKeyPress(i, e)}
          keyboardType="number-pad"
          inputMode="numeric"
          textContentType={i === 0 ? 'oneTimeCode' : 'none'}
          autoComplete={i === 0 ? 'sms-otp' : 'off'}
          selectTextOnFocus
          caretHidden
          maxLength={OTP_LENGTH}
          accessibilityLabel={`Digit ${i + 1} of ${OTP_LENGTH}`}
          style={[
            styles.box,
            value[i] ? styles.filled : null,
            hasError ? styles.error : null,
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 12 },
  box: {
    width: 56,
    height: 58,
    borderRadius: radius.box,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    color: colors.text,
    fontSize: 24,
    fontWeight: '700',
    textAlign: 'center',
  },
  filled: { borderColor: colors.primary },
  error: { borderColor: colors.danger },
});
