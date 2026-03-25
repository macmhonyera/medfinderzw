import React, { useRef, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, FontSize, Radius, Shadow, Spacing } from '@/constants/theme';

interface SearchBarProps extends Omit<TextInputProps, 'onSubmitEditing'> {
  onSearch:     (query: string) => void;
  onClear?:     () => void;
  placeholder?: string;
  autoFocus?:   boolean;
}

export function SearchBar({
  onSearch,
  onClear,
  placeholder = 'Drug name, brand, or condition…',
  value,
  onChangeText,
  autoFocus,
  ...rest
}: SearchBarProps) {
  const inputRef  = useRef<TextInput>(null);
  const [focused, setFocused] = useState(false);
  const hasValue  = typeof value === 'string' && value.length > 0;

  const handleSubmit = () => {
    if (typeof value === 'string' && value.trim().length >= 2) {
      onSearch(value.trim());
    }
  };

  const handleClear = () => {
    onChangeText?.('');
    onClear?.();
    inputRef.current?.focus();
  };

  return (
    <View
      style={[
        styles.container,
        focused && styles.containerFocused,
      ]}
    >
      <Ionicons
        name="search-outline"
        size={19}
        color={focused ? Colors.primary : Colors.textMuted}
        style={styles.icon}
      />

      <TextInput
        ref={inputRef}
        {...rest}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={Colors.textMuted}
        returnKeyType="search"
        onSubmitEditing={handleSubmit}
        autoFocus={autoFocus}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={styles.input}
      />

      {hasValue && (
        <Pressable onPress={handleClear} hitSlop={10} style={styles.clearBtn}>
          <Ionicons name="close-circle" size={17} color={Colors.textMuted} />
        </Pressable>
      )}

      <Pressable
        onPress={handleSubmit}
        disabled={!hasValue}
        style={[styles.searchBtn, !hasValue && styles.searchBtnDisabled]}
        hitSlop={4}
      >
        <Text style={styles.searchBtnText}>Search</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection:     'row',
    alignItems:        'center',
    backgroundColor:   Colors.surface,
    borderRadius:      Radius.full,
    paddingHorizontal: Spacing.md,
    paddingVertical:   Spacing.xs,
    borderWidth:       1.5,
    borderColor:       Colors.border,
    ...Shadow.sm,
  },
  containerFocused: {
    borderColor: Colors.borderFocus,
  },
  icon:  { marginRight: Spacing.xs + 2 },
  input: {
    flex:            1,
    fontSize:        FontSize.md,
    color:           Colors.text,
    paddingVertical: Spacing.xs + 3,
  },
  clearBtn: {
    padding:     Spacing.xs,
    marginRight: Spacing.xxs,
  },
  searchBtn: {
    backgroundColor:   Colors.primary,
    borderRadius:      Radius.full,
    paddingHorizontal: Spacing.md + 2,
    paddingVertical:   Spacing.xs + 3,
  },
  searchBtnDisabled: { opacity: 0.45 },
  searchBtnText: {
    color:      Colors.textInverse,
    fontWeight: '600',
    fontSize:   FontSize.sm,
  },
});
