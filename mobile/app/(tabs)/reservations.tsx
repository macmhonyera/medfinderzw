import {
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { reservationsService } from '@/services/reservations.service';
import { Reservation, ReservationStatus, RESERVATION_STATUS_LABEL } from '@/types';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { Spinner } from '@/components/ui/Spinner';
import { ReservationSkeleton } from '@/components/ui/SkeletonLoader';
import {
  Colors, FontSize, FontWeight, LineHeight, Radius, Shadow, Spacing,
} from '@/constants/theme';

// ─── Status config ────────────────────────────────────────────────────────────

const STATUS_BADGE_COLOR: Record<ReservationStatus, 'warning' | 'info' | 'success' | 'neutral' | 'error'> = {
  PENDING:   'warning',
  CONFIRMED: 'info',
  READY:     'success',
  COLLECTED: 'neutral',
  CANCELLED: 'neutral',
  DECLINED:  'error',
  EXPIRED:   'neutral',
};

const STATUS_ICON: Record<ReservationStatus, React.ComponentProps<typeof Ionicons>['name']> = {
  PENDING:   'time-outline',
  CONFIRMED: 'checkmark-circle-outline',
  READY:     'bag-check-outline',
  COLLECTED: 'checkmark-done-outline',
  CANCELLED: 'close-circle-outline',
  DECLINED:  'close-circle-outline',
  EXPIRED:   'timer-outline',
};

// ─── Card ─────────────────────────────────────────────────────────────────────

function ReservationCard({ item }: { item: Reservation }) {
  const qc      = useQueryClient();
  const canCancel  = item.status === 'PENDING' || item.status === 'CONFIRMED';
  const isExpired  = new Date(item.expiresAt) < new Date() && item.status === 'PENDING';

  const { mutate: cancel, isPending } = useMutation({
    mutationFn: () => reservationsService.cancel(item.id),
    onSuccess:  () => qc.invalidateQueries({ queryKey: ['reservations'] }),
  });

  return (
    <View style={[styles.card, isExpired && styles.cardExpired]}>

      {/* ── Header: drug + status ────────────────────────────────────────── */}
      <View style={styles.cardHeader}>
        <View style={{ flex: 1, marginRight: Spacing.sm }}>
          <Text style={styles.drugName} numberOfLines={2}>
            {item.inventoryItem.drug.name}
          </Text>
          <Text style={styles.drugMeta}>
            {item.inventoryItem.form.charAt(0) +
              item.inventoryItem.form.slice(1).toLowerCase().replace(/_/g, ' ')}
            {item.inventoryItem.strength ? ` · ${item.inventoryItem.strength}` : ''}
          </Text>
        </View>
        <Badge
          label={RESERVATION_STATUS_LABEL[item.status] ?? item.status}
          color={STATUS_BADGE_COLOR[item.status] ?? 'neutral'}
          dot
          size="md"
        />
      </View>

      {/* ── Pharmacy info ────────────────────────────────────────────────── */}
      <View style={styles.pharmacyRow}>
        <Ionicons name="business-outline" size={13} color={Colors.primary} />
        <Text style={styles.pharmacyName} numberOfLines={1}>
          {item.branch.pharmacy.name}
        </Text>
        <Text style={styles.sep}>·</Text>
        <Text style={styles.branchName} numberOfLines={1}>
          {item.branch.name}
        </Text>
      </View>
      <View style={styles.addressRow}>
        <Ionicons name="location-outline" size={12} color={Colors.textMuted} />
        <Text style={styles.address} numberOfLines={1}>
          {item.branch.address}, {item.branch.city}
        </Text>
      </View>

      <View style={styles.divider} />

      {/* ── Price + quantity ─────────────────────────────────────────────── */}
      <View style={styles.metaRow}>
        <View style={styles.metaItem}>
          <Text style={styles.metaLabel}>Packs</Text>
          <Text style={styles.metaValue}>
            {item.quantityPacks} × {item.inventoryItem.packSize} {item.inventoryItem.unit}
          </Text>
        </View>
        <View style={styles.metaItem}>
          <Text style={styles.metaLabel}>Price</Text>
          <Text style={[styles.metaValue, styles.metaPrice]}>${item.priceSnapshot}</Text>
        </View>
        <View style={styles.metaItem}>
          <Text style={styles.metaLabel}>
            {canCancel ? 'Expires' : 'Created'}
          </Text>
          <Text style={styles.metaValue}>
            {canCancel
              ? new Date(item.expiresAt).toLocaleTimeString('en-ZW', {
                  hour: '2-digit', minute: '2-digit',
                })
              : new Date(item.createdAt).toLocaleDateString('en-ZW', {
                  day: 'numeric', month: 'short',
                })}
          </Text>
        </View>
      </View>

      {/* ── Contact ──────────────────────────────────────────────────────── */}
      {item.branch.phone && (
        <View style={styles.contactRow}>
          <Ionicons name="call-outline" size={12} color={Colors.textMuted} />
          <Text style={styles.contactText}>{item.branch.phone}</Text>
          {item.branch.whatsapp && (
            <>
              <Text style={styles.sep}>·</Text>
              <Ionicons name="logo-whatsapp" size={12} color="#25D366" />
              <Text style={[styles.contactText, { color: '#25D366' }]}>
                {item.branch.whatsapp}
              </Text>
            </>
          )}
        </View>
      )}

      {/* ── Expired warning ──────────────────────────────────────────────── */}
      {isExpired && (
        <View style={styles.expiredBanner}>
          <Ionicons name="timer-outline" size={14} color={Colors.warningDark} />
          <Text style={styles.expiredText}>Hold expired — please search again</Text>
        </View>
      )}

      {/* ── Cancel action ────────────────────────────────────────────────── */}
      {canCancel && (
        <Pressable
          style={[styles.cancelBtn, isPending && { opacity: 0.5 }]}
          disabled={isPending}
          onPress={() =>
            Alert.alert(
              'Cancel reservation?',
              'This cannot be undone.',
              [
                { text: 'Keep it',   style: 'cancel' },
                { text: 'Cancel',    style: 'destructive', onPress: () => cancel() },
              ],
            )
          }
        >
          <Ionicons name="close-circle-outline" size={15} color={Colors.error} />
          <Text style={styles.cancelBtnText}>
            {isPending ? 'Cancelling…' : 'Cancel Reservation'}
          </Text>
        </Pressable>
      )}
    </View>
  );
}

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function ReservationsScreen() {
  const insets = useSafeAreaInsets();

  const { data, isLoading, error, refetch, isRefetching } = useQuery({
    queryKey: ['reservations'],
    queryFn:  reservationsService.listMine,
  });

  if (isLoading) {
    return (
      <View style={[styles.container, { paddingBottom: insets.bottom + Spacing.xl }]}>
        <View style={styles.list}>
          <ReservationSkeleton />
          <ReservationSkeleton />
        </View>
      </View>
    );
  }

  if (error) {
    return (
      <EmptyState
        emoji="⚠️"
        title="Couldn't load reservations"
        description={(error as Error).message}
        action={{ label: 'Retry', onPress: () => refetch() }}
      />
    );
  }

  return (
    <FlatList
      data={data ?? []}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => <ReservationCard item={item} />}
      contentContainerStyle={
        (data?.length ?? 0) === 0
          ? styles.emptyContainer
          : [styles.list, { paddingBottom: insets.bottom + Spacing.xl }]
      }
      onRefresh={refetch}
      refreshing={isRefetching}
      showsVerticalScrollIndicator={false}
      ItemSeparatorComponent={() => <View style={{ height: Spacing.sm }} />}
      ListEmptyComponent={
        <EmptyState
          emoji="📋"
          title="No reservations yet"
          description="Search for a medicine and reserve it at a nearby pharmacy. Your holds appear here."
        />
      }
    />
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container:      { flex: 1, backgroundColor: Colors.background },
  list:           { padding: Spacing.md },
  emptyContainer: { flex: 1 },

  card: {
    backgroundColor: Colors.surface,
    borderRadius:    Radius.lg,
    padding:         Spacing.md,
    borderWidth:     1,
    borderColor:     Colors.border,
    ...Shadow.sm,
  },
  cardExpired: {
    borderColor:     '#FECACA',
    backgroundColor: '#FFFAFA',
  },

  // Header
  cardHeader: {
    flexDirection: 'row',
    alignItems:    'flex-start',
    marginBottom:  Spacing.sm,
  },
  drugName: {
    fontSize:   FontSize.md,
    fontWeight: FontWeight.bold,
    color:      Colors.text,
    lineHeight: LineHeight.md,
    marginBottom: 2,
  },
  drugMeta: {
    fontSize: FontSize.xs,
    color:    Colors.textSecondary,
  },

  // Pharmacy
  pharmacyRow: {
    flexDirection: 'row',
    alignItems:    'center',
    gap:           Spacing.xs,
    marginBottom:  3,
  },
  pharmacyName: {
    fontSize:   FontSize.sm,
    fontWeight: FontWeight.semibold,
    color:      Colors.primary,
    flexShrink: 1,
  },
  sep:        { fontSize: FontSize.xs, color: Colors.textMuted },
  branchName: {
    fontSize:   FontSize.sm,
    color:      Colors.textSecondary,
    flex:       1,
    flexShrink: 1,
  },
  addressRow: {
    flexDirection: 'row',
    alignItems:    'center',
    gap:           3,
  },
  address: {
    fontSize: FontSize.xs,
    color:    Colors.textMuted,
    flex:     1,
  },

  divider: {
    height:          1,
    backgroundColor: Colors.borderLight,
    marginVertical:  Spacing.sm,
  },

  // Meta
  metaRow: {
    flexDirection:  'row',
    gap:            Spacing.md,
    marginBottom:   Spacing.sm,
  },
  metaItem:  { flex: 1 },
  metaLabel: {
    fontSize:     FontSize.xxs,
    fontWeight:   FontWeight.bold,
    color:        Colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom:  2,
  },
  metaValue: {
    fontSize:   FontSize.sm,
    fontWeight: FontWeight.medium,
    color:      Colors.text,
  },
  metaPrice: {
    color:      Colors.primary,
    fontWeight: FontWeight.bold,
  },

  // Contact
  contactRow: {
    flexDirection: 'row',
    alignItems:    'center',
    gap:           4,
    marginBottom:  Spacing.xs,
  },
  contactText: {
    fontSize: FontSize.xs,
    color:    Colors.textSecondary,
  },

  // Expired
  expiredBanner: {
    flexDirection:   'row',
    alignItems:      'center',
    gap:             Spacing.xs,
    backgroundColor: Colors.warningLight,
    borderRadius:    Radius.sm,
    borderWidth:     1,
    borderColor:     '#FDE68A',
    padding:         Spacing.xs + 2,
    marginBottom:    Spacing.sm,
  },
  expiredText: {
    fontSize:   FontSize.xs,
    color:      Colors.warningDark,
    fontWeight: FontWeight.semibold,
  },

  // Cancel
  cancelBtn: {
    flexDirection:   'row',
    alignItems:      'center',
    justifyContent:  'center',
    gap:             Spacing.xs,
    marginTop:       Spacing.xs,
    borderWidth:     1.5,
    borderColor:     Colors.error,
    borderRadius:    Radius.md,
    paddingVertical: Spacing.sm,
  },
  cancelBtnText: {
    color:      Colors.error,
    fontWeight: FontWeight.semibold,
    fontSize:   FontSize.sm,
  },
});
