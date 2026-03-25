import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Colors, FontSize, FontWeight, LineHeight, Radius, Spacing } from '@/constants/theme';

interface EmptyStateProps {
  emoji?:           string;
  title:            string;
  description?:     string;
  action?:          { label: string; onPress: () => void };
  secondaryAction?: { label: string; onPress: () => void };
}

export function EmptyState({
  emoji       = '🔍',
  title,
  description,
  action,
  secondaryAction,
}: EmptyStateProps) {
  return (
    <View style={styles.container}>
      {/* Icon in a soft circle */}
      <View style={styles.iconRing}>
        <Text style={styles.emoji}>{emoji}</Text>
      </View>

      <Text style={styles.title}>{title}</Text>
      {description && <Text style={styles.description}>{description}</Text>}

      {action && (
        <Pressable
          style={({ pressed }) => [styles.primaryBtn, pressed && styles.primaryBtnPressed]}
          onPress={action.onPress}
        >
          <Text style={styles.primaryBtnText}>{action.label}</Text>
        </Pressable>
      )}

      {secondaryAction && (
        <Pressable
          style={({ pressed }) => [styles.ghostBtn, pressed && { opacity: 0.7 }]}
          onPress={secondaryAction.onPress}
        >
          <Text style={styles.ghostBtnText}>{secondaryAction.label}</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex:              1,
    justifyContent:    'center',
    alignItems:        'center',
    paddingHorizontal: Spacing.xl,
    paddingVertical:   Spacing.xxl,
  },

  iconRing: {
    width:           84,
    height:          84,
    borderRadius:    42,
    backgroundColor: Colors.surfaceHover,
    borderWidth:     1,
    borderColor:     Colors.border,
    justifyContent:  'center',
    alignItems:      'center',
    marginBottom:    Spacing.lg,
  },
  emoji: {
    fontSize:  36,
    textAlign: 'center',
  },

  title: {
    fontSize:     FontSize.xl,
    fontWeight:   FontWeight.bold,
    color:        Colors.text,
    textAlign:    'center',
    lineHeight:   LineHeight.xl,
    marginBottom: Spacing.sm,
  },

  description: {
    fontSize:     FontSize.sm,
    color:        Colors.textSecondary,
    textAlign:    'center',
    lineHeight:   LineHeight.sm,
    marginBottom: Spacing.xl,
    maxWidth:     280,
  },

  primaryBtn: {
    backgroundColor:   Colors.primary,
    paddingHorizontal: Spacing.xl + 4,
    paddingVertical:   Spacing.sm + 3,
    borderRadius:      Radius.full,
    marginBottom:      Spacing.sm,
  },
  primaryBtnPressed: { opacity: 0.85 },
  primaryBtnText: {
    color:      Colors.textInverse,
    fontWeight: FontWeight.semibold,
    fontSize:   FontSize.sm,
  },

  ghostBtn: {
    paddingHorizontal: Spacing.xl,
    paddingVertical:   Spacing.sm,
  },
  ghostBtnText: {
    color:      Colors.primary,
    fontWeight: FontWeight.medium,
    fontSize:   FontSize.sm,
  },
});
