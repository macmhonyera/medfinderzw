import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View, ViewStyle } from 'react-native';
import { Colors, Radius, Spacing } from '@/constants/theme';

// ─── Base skeleton block ──────────────────────────────────────────────────────

interface SkeletonProps {
  width?:        number | `${number}%`;
  height?:       number;
  borderRadius?: number;
  style?:        ViewStyle;
}

export function Skeleton({
  width        = '100%',
  height       = 16,
  borderRadius = Radius.xs,
  style,
}: SkeletonProps) {
  const opacity = useRef(new Animated.Value(0.45)).current;

  useEffect(() => {
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1,    duration: 750, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.35, duration: 750, useNativeDriver: true }),
      ]),
    );
    anim.start();
    return () => anim.stop();
  }, []);

  return (
    <Animated.View
      style={[
        styles.base,
        { width: width as any, height, borderRadius, opacity },
        style,
      ]}
    />
  );
}

// ─── Search result card skeleton ─────────────────────────────────────────────

export function SearchResultSkeleton() {
  return (
    <View style={styles.card}>
      {/* Drug row */}
      <View style={styles.row}>
        <View style={{ flex: 1, marginRight: Spacing.md }}>
          <Skeleton height={19} width="68%" style={{ marginBottom: 6 }} />
          <Skeleton height={13} width="44%" />
        </View>
        <Skeleton height={26} width={78} borderRadius={Radius.full} />
      </View>

      {/* Price */}
      <Skeleton height={32} width="38%" style={{ marginTop: Spacing.md, marginBottom: 4 }} />
      <Skeleton height={12} width="58%" style={{ marginBottom: Spacing.sm }} />

      <View style={styles.divider} />

      {/* Pharmacy */}
      <Skeleton height={14} width="72%" style={{ marginBottom: 5 }} />
      <Skeleton height={12} width="48%" style={{ marginBottom: 6 }} />

      {/* Hours + distance */}
      <View style={[styles.row, { justifyContent: 'space-between' }]}>
        <Skeleton height={12} width="42%" />
        <Skeleton height={20} width={72} borderRadius={Radius.full} />
      </View>

      <View style={styles.divider} />

      {/* Actions */}
      <View style={[styles.row, { gap: Spacing.xs }]}>
        <Skeleton height={36} width={64} borderRadius={Radius.sm} />
        <Skeleton height={36} width={88} borderRadius={Radius.sm} />
        <View style={{ flex: 1 }} />
        <Skeleton height={36} width={96} borderRadius={Radius.md} />
      </View>
    </View>
  );
}

// ─── Reservation card skeleton ────────────────────────────────────────────────

export function ReservationSkeleton() {
  return (
    <View style={styles.card}>
      <View style={[styles.row, { marginBottom: Spacing.sm }]}>
        <Skeleton height={18} width="55%" style={{ marginBottom: 5 }} />
        <Skeleton height={24} width={84} borderRadius={Radius.full} />
      </View>
      <Skeleton height={14} width="70%" style={{ marginBottom: 4 }} />
      <Skeleton height={12} width="50%" style={{ marginBottom: Spacing.md }} />
      <View style={styles.divider} />
      <View style={[styles.row, { justifyContent: 'space-between' }]}>
        <Skeleton height={12} width="30%" />
        <Skeleton height={12} width="35%" />
      </View>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  base: { backgroundColor: Colors.skeleton },
  card: {
    backgroundColor: Colors.surface,
    borderRadius:    Radius.lg,
    padding:         Spacing.md,
    borderWidth:     1,
    borderColor:     Colors.border,
  },
  row:     { flexDirection: 'row', alignItems: 'center' },
  divider: { height: 1, backgroundColor: Colors.borderLight, marginVertical: Spacing.sm },
});
