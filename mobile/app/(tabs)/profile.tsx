import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/context/auth.context';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { EmptyState } from '@/components/ui/EmptyState';
import { Badge } from '@/components/ui/Badge';
import { reservationsService } from '@/services/reservations.service';
import { Reservation, ReservationStatus, RESERVATION_STATUS_LABEL } from '@/types';
import {
  Colors, FontSize, FontWeight, LineHeight, Radius, Shadow, Spacing,
} from '@/constants/theme';

const ROLE_LABEL: Record<string, string> = {
  PATIENT:    'Patient',
  PHARMACIST: 'Pharmacist',
  ADMIN:      'Administrator',
};

const STATUS_COLOR: Record<ReservationStatus, 'success' | 'warning' | 'info' | 'error' | 'neutral'> = {
  PENDING:   'warning',
  CONFIRMED: 'info',
  READY:     'success',
  COLLECTED: 'neutral',
  CANCELLED: 'neutral',
  DECLINED:  'error',
  EXPIRED:   'neutral',
};

export default function ProfileScreen() {
  const router   = useRouter();
  const insets   = useSafeAreaInsets();
  const { user, signOut } = useAuth();
  const qc       = useQueryClient();

  const { data: reservations } = useQuery({
    queryKey: ['reservations'],
    queryFn:  () => reservationsService.listMine(),
    enabled:  !!user,
    staleTime: 30_000,
  });

  const handleSignOut = () => {
    Alert.alert('Sign out?', 'You will need to sign in again.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text:  'Sign Out',
        style: 'destructive',
        onPress: async () => {
          await signOut();
          qc.clear();
        },
      },
    ]);
  };

  if (!user) {
    return (
      <EmptyState
        emoji="🔒"
        title="Sign in to view profile"
        description="Create an account to reserve medicine and track your searches."
        action={{ label: 'Sign In', onPress: () => router.push('/(auth)/login') }}
        secondaryAction={{ label: 'Create account', onPress: () => router.push('/(auth)/register') }}
      />
    );
  }

  const activeReservations = reservations?.filter(
    (r: Reservation) =>
      r.status === 'PENDING' || r.status === 'CONFIRMED' || r.status === 'READY',
  ) ?? [];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ paddingBottom: insets.bottom + Spacing.xxl }}
      showsVerticalScrollIndicator={false}
    >
      {/* ── Avatar header ─────────────────────────────────────────────────── */}
      <View style={styles.header}>
        <View style={styles.heroDeco} />
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {user.firstName[0]}{user.lastName[0]}
          </Text>
        </View>
        <Text style={styles.name}>{user.firstName} {user.lastName}</Text>
        <View style={styles.rolePill}>
          <Text style={styles.roleText}>{ROLE_LABEL[user.role] ?? user.role}</Text>
        </View>
      </View>

      {/* ── Account details ───────────────────────────────────────────────── */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Account</Text>
        <InfoRow icon="mail-outline"     label="Email"        value={user.email} />
        {user.phone && (
          <InfoRow icon="call-outline"   label="Phone"        value={user.phone} />
        )}
        <InfoRow
          icon="calendar-outline"
          label="Member since"
          value={new Date(user.createdAt).toLocaleDateString('en-ZW', {
            year: 'numeric', month: 'long',
          })}
        />
      </View>

      {/* ── Active reservations ───────────────────────────────────────────── */}
      <View style={styles.section}>
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>My Reservations</Text>
          {reservations && reservations.length > 0 && (
            <Text style={styles.sectionCount}>{reservations.length} total</Text>
          )}
        </View>

        {activeReservations.length === 0 ? (
          <View style={styles.emptyReservations}>
            <Ionicons name="calendar-outline" size={26} color={Colors.textMuted} />
            <Text style={styles.emptyReservationsText}>No active reservations</Text>
          </View>
        ) : (
          activeReservations.map((res: Reservation) => (
            <View key={res.id} style={styles.reservationRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.reservationDrug} numberOfLines={1}>
                  {res.inventoryItem.drug.name}
                </Text>
                <Text style={styles.reservationMeta}>
                  {res.branch.pharmacy.name} · {res.branch.name}
                </Text>
                <Text style={styles.reservationTime}>
                  {res.quantityPacks} pack{res.quantityPacks !== 1 ? 's' : ''}
                  {res.expiresAt
                    ? ` · expires ${new Date(res.expiresAt).toLocaleTimeString('en-ZW', {
                        hour: '2-digit', minute: '2-digit',
                      })}`
                    : ''}
                </Text>
              </View>
              <Badge
                label={RESERVATION_STATUS_LABEL[res.status] ?? res.status}
                color={STATUS_COLOR[res.status] ?? 'neutral'}
                dot
                size="sm"
              />
            </View>
          ))
        )}
      </View>

      {/* ── Sign out ──────────────────────────────────────────────────────── */}
      <View style={[styles.section, { marginTop: Spacing.xs }]}>
        <Pressable
          style={({ pressed }) => [styles.signOutBtn, pressed && { opacity: 0.8 }]}
          onPress={handleSignOut}
        >
          <Ionicons name="log-out-outline" size={18} color={Colors.error} />
          <Text style={styles.signOutText}>Sign Out</Text>
        </Pressable>
      </View>

      <Text style={styles.version}>MedFinderZW v1.0.0</Text>
    </ScrollView>
  );
}

// ─── InfoRow ──────────────────────────────────────────────────────────────────

function InfoRow({
  icon, label, value,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  value: string;
}) {
  return (
    <View style={styles.infoRow}>
      <Ionicons name={icon} size={15} color={Colors.textMuted} style={{ marginTop: 1, flexShrink: 0 }} />
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue} numberOfLines={1}>{value}</Text>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },

  // Header
  header: {
    alignItems:      'center',
    paddingVertical: Spacing.xl + 4,
    paddingTop:      Spacing.xxl,
    backgroundColor: Colors.primary,
    gap:             Spacing.xs,
    overflow:        'hidden',
    position:        'relative',
  },
  heroDeco: {
    position:        'absolute',
    top:             -40,
    right:           -40,
    width:           160,
    height:          160,
    borderRadius:    80,
    backgroundColor: 'rgba(255,255,255,0.07)',
  },
  avatar: {
    width:           80,
    height:          80,
    borderRadius:    40,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderWidth:     2,
    borderColor:     'rgba(255,255,255,0.35)',
    justifyContent:  'center',
    alignItems:      'center',
    marginBottom:    Spacing.xs + 2,
  },
  avatarText: {
    fontSize:   28,
    fontWeight: FontWeight.bold,
    color:      '#fff',
    letterSpacing: 1,
  },
  name: {
    fontSize:   FontSize.xl,
    fontWeight: FontWeight.bold,
    color:      '#fff',
    lineHeight: LineHeight.xl,
    letterSpacing: -0.2,
  },
  rolePill: {
    backgroundColor:   'rgba(255,255,255,0.18)',
    paddingHorizontal: Spacing.md,
    paddingVertical:   Spacing.xxs + 2,
    borderRadius:      Radius.full,
    borderWidth:       1,
    borderColor:       'rgba(255,255,255,0.25)',
    marginTop:         2,
  },
  roleText: {
    color:      '#fff',
    fontSize:   FontSize.xs,
    fontWeight: FontWeight.semibold,
    letterSpacing: 0.3,
  },

  // Sections
  section: {
    backgroundColor:  Colors.surface,
    marginTop:        Spacing.md,
    marginHorizontal: Spacing.md,
    borderRadius:     Radius.lg,
    borderWidth:      1,
    borderColor:      Colors.border,
    overflow:         'hidden',
    ...Shadow.xs,
  },
  sectionHeaderRow: {
    flexDirection:     'row',
    justifyContent:    'space-between',
    alignItems:        'center',
    paddingHorizontal: Spacing.md,
    paddingTop:        Spacing.md,
    paddingBottom:     Spacing.xs,
  },
  sectionTitle: {
    fontSize:      FontSize.xs,
    fontWeight:    FontWeight.bold,
    color:         Colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  sectionCount: {
    fontSize: FontSize.xs,
    color:    Colors.textMuted,
  },

  infoRow: {
    flexDirection:     'row',
    alignItems:        'center',
    gap:               Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical:   Spacing.sm + 3,
    borderTopWidth:    1,
    borderTopColor:    Colors.borderLight,
  },
  infoLabel: {
    fontSize: FontSize.sm,
    color:    Colors.textSecondary,
    width:    96,
  },
  infoValue: {
    flex:       1,
    fontSize:   FontSize.sm,
    color:      Colors.text,
    fontWeight: FontWeight.medium,
    textAlign:  'right',
  },

  // Reservations
  emptyReservations: {
    alignItems:     'center',
    paddingVertical: Spacing.lg,
    gap:            Spacing.xs,
  },
  emptyReservationsText: {
    fontSize: FontSize.sm,
    color:    Colors.textMuted,
  },
  reservationRow: {
    flexDirection:     'row',
    alignItems:        'center',
    gap:               Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical:   Spacing.sm + 3,
    borderTopWidth:    1,
    borderTopColor:    Colors.borderLight,
  },
  reservationDrug: {
    fontSize:   FontSize.sm,
    fontWeight: FontWeight.semibold,
    color:      Colors.text,
    marginBottom: 2,
  },
  reservationMeta: {
    fontSize:  FontSize.xs,
    color:     Colors.textSecondary,
    marginBottom: 1,
  },
  reservationTime: {
    fontSize: FontSize.xs,
    color:    Colors.textMuted,
  },

  // Sign out
  signOutBtn: {
    flexDirection:   'row',
    alignItems:      'center',
    justifyContent:  'center',
    gap:             Spacing.sm,
    margin:          Spacing.md,
    borderWidth:     1.5,
    borderColor:     Colors.error,
    borderRadius:    Radius.md,
    paddingVertical: Spacing.md,
  },
  signOutText: {
    color:      Colors.error,
    fontWeight: FontWeight.bold,
    fontSize:   FontSize.md,
  },

  version: {
    textAlign: 'center',
    color:     Colors.textMuted,
    fontSize:  FontSize.xs,
    marginTop: Spacing.lg,
  },
});
