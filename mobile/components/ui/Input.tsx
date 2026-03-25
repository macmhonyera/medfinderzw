import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
} from 'react-native';
import { Colors, FontSize, FontWeight, Radius, Spacing } from '@/constants/theme';

interface InputProps extends TextInputProps {
  label?:      string;
  error?:      string;
  hint?:       string;
  leftIcon?:   React.ReactNode;
  rightIcon?:  React.ReactNode;
}

export function Input({
  label,
  error,
  hint,
  leftIcon,
  rightIcon,
  style,
  ...rest
}: InputProps) {
  const [focused, setFocused] = useState(false);

  return (
    <View style={styles.wrapper}>
      {label && <Text style={styles.label}>{label}</Text>}

      <View
        style={[
          styles.container,
          focused && styles.containerFocused,
          !!error && styles.containerError,
        ]}
      >
        {leftIcon && <View style={styles.iconLeft}>{leftIcon}</View>}

        <TextInput
          {...rest}
          style={[styles.input, !!leftIcon && styles.inputWithLeft, style]}
          placeholderTextColor={Colors.textMuted}
          onFocus={(e) => { setFocused(true); rest.onFocus?.(e); }}
          onBlur={(e)  => { setFocused(false); rest.onBlur?.(e); }}
        />

        {rightIcon && <View style={styles.iconRight}>{rightIcon}</View>}
      </View>

      {!!error && <Text style={styles.error}>{error}</Text>}
      {!error && hint && <Text style={styles.hint}>{hint}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { marginBottom: Spacing.sm },

  label: {
    fontSize:     FontSize.sm,
    fontWeight:   FontWeight.semibold,
    color:        Colors.textSecondary,
    marginBottom: Spacing.xs,
  },

  container: {
    flexDirection:  'row',
    alignItems:     'center',
    borderWidth:    1.5,
    borderColor:    Colors.border,
    borderRadius:   Radius.md,
    backgroundColor: Colors.surface,
    paddingHorizontal: Spacing.md,
  },
  containerFocused: { borderColor: Colors.borderFocus },
  containerError:   { borderColor: Colors.error },

  input: {
    flex:            1,
    paddingVertical: Spacing.sm + 3,
    fontSize:        FontSize.md,
    color:           Colors.text,
  },
  inputWithLeft: { marginLeft: Spacing.xs },

  iconLeft:  { marginRight: Spacing.xs },
  iconRight: { marginLeft: Spacing.xs },

  error: {
    fontSize:   FontSize.xs,
    color:      Colors.error,
    marginTop:  Spacing.xxs + 1,
  },
  hint: {
    fontSize:  FontSize.xs,
    color:     Colors.textMuted,
    marginTop: Spacing.xxs + 1,
  },
});
