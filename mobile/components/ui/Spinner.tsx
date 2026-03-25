import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Colors, FontSize, Spacing } from '@/constants/theme';

interface SpinnerProps {
  label?: string;
  size?:  'small' | 'large';
  full?:  boolean; // fills flex parent
}

export function Spinner({ label, size = 'large', full = false }: SpinnerProps) {
  return (
    <View style={[styles.container, full && styles.full]}>
      <ActivityIndicator size={size} color={Colors.primary} />
      {label && <Text style={styles.label}>{label}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems:     'center',
    justifyContent: 'center',
    padding:        Spacing.lg,
    gap:            Spacing.sm,
  },
  full: { flex: 1 },
  label: {
    fontSize: FontSize.sm,
    color:    Colors.textSecondary,
  },
});
