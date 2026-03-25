import { StyleSheet, Text, View } from 'react-native';
import { Colors, FontSize, FontWeight, Radius, Spacing } from '@/constants/theme';

type Color = 'primary' | 'success' | 'error' | 'warning' | 'info' | 'neutral';
type Size  = 'sm' | 'md';

interface BadgeProps {
  label:  string;
  color?: Color;
  size?:  Size;
  dot?:   boolean;
}

const BG: Record<Color, string> = {
  primary: Colors.primaryLight,
  success: Colors.successLight,
  error:   Colors.errorLight,
  warning: Colors.warningLight,
  info:    Colors.infoLight,
  neutral: Colors.surfaceHover,
};

const BORDER: Record<Color, string> = {
  primary: '#99F6E4', // teal-200
  success: '#A7F3D0', // emerald-200
  error:   '#FECACA', // red-200
  warning: '#FDE68A', // amber-200
  info:    '#BFDBFE', // blue-200
  neutral: Colors.border,
};

const TEXT: Record<Color, string> = {
  primary: Colors.primaryDark,
  success: Colors.successDark,
  error:   Colors.errorDark,
  warning: Colors.warningDark,
  info:    Colors.infoDark,
  neutral: Colors.textSecondary,
};

const DOT: Record<Color, string> = {
  primary: Colors.primary,
  success: Colors.success,
  error:   Colors.error,
  warning: Colors.warning,
  info:    Colors.info,
  neutral: Colors.textMuted,
};

export function Badge({ label, color = 'neutral', size = 'sm', dot = false }: BadgeProps) {
  return (
    <View
      style={[
        styles.base,
        styles[`size_${size}`],
        { backgroundColor: BG[color], borderColor: BORDER[color] },
      ]}
    >
      {dot && (
        <View style={[styles.dot, { backgroundColor: DOT[color] }]} />
      )}
      <Text style={[styles.label, styles[`labelSize_${size}`], { color: TEXT[color] }]}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection:  'row',
    alignItems:     'center',
    borderRadius:   Radius.full,
    alignSelf:      'flex-start',
    borderWidth:    1,
  },
  size_sm: { paddingHorizontal: Spacing.sm, paddingVertical: 3 },
  size_md: { paddingHorizontal: Spacing.md, paddingVertical: Spacing.xs + 1 },

  dot: {
    width:        5,
    height:       5,
    borderRadius: 3,
    marginRight:  Spacing.xxs + 2,
    flexShrink:   0,
  },

  label:        { fontWeight: FontWeight.semibold },
  labelSize_sm: { fontSize: FontSize.xxs },
  labelSize_md: { fontSize: FontSize.xs },
});
