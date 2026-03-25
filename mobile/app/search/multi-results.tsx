import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { searchService } from '@/services/search.service';
import { MultiDrugBranchResult } from '@/types';
import { Badge } from '@/components/ui/Badge';
import {
  Colors, FontSize, FontWeight, LineHeight, Radius, Shadow, Spacing,
} from '@/constants/theme';

// ─── Payment method display config ───────────────────────────────────────────

const PAYMENT_CONFIG: Record<string, { label: string; icon: string; color: string }> = {
  CASH:       { label: 'Cash',       icon: '💵', color: '#15803D' },
  ECOCASH:    { label: 'EcoCash',    icon: '📱', color: '#E11D48' },
  ONEMONEY:   { label: 'OneMoney',   icon: '📲', color: '#7C3AED' },
  INNBUCKS:   { label: 'InnBucks',   icon: '💸', color: '#0891B2' },
  ZIMSWITCH:  { label: 'ZimSwitch',  icon: '🏦', color: '#D97706' },
  VISA:       { label: 'Visa',       icon: '💳', color: '#1D4ED8' },
  MASTERCARD: { label: 'Mastercard', icon: '💳', color: '#DC2626' },
};

const MEDICAL_AID_CONFIG: Record<string, { label: string; color: string }> = {
  CIMAS:       { label: 'CIMAS',        color: '#0891B2' },
  PSMAS:       { label: 'PSMAS',        color: '#7C3AED' },
  NSSA:        { label: 'NSSA',         color: '#059669' },
  FIRST_MUTUAL:{ label: 'First Mutual', color: '#D97706' },
  ZB_HEALTH:   { label: 'ZB Health',    color: '#1D4ED8' },
  GEMS:        { label: 'GEMS',         color: '#DC2626' },
  MEDTECH:     { label: 'Medtech',      color: '#7C3AED' },
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

function getOpenStatus(r: MultiDrugBranchResult) {
  if (r.isOpen24h) return { label: 'Open 24 hours', open: true };
  const hhmm = (s: string) => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
  const cur = new Date().getHours() * 60 + new Date().getMinutes();
  const open = cur >= hhmm(r.openingTime) && cur < hhmm(r.closingTime);
  return {
    label: open ? `Open · closes ${r.closingTime}` : `Closed · opens ${r.openingTime}`,
    open,
  };
}

// ─── Branch result card ───────────────────────────────────────────────────────

function BranchCard({ item }: { item: MultiDrugBranchResult }) {
  const { label: hoursLabel, open: isOpen } = getOpenStatus(item);
  const isFullyStocked = item.missingDrugs.length === 0;

  return (
    <View style={[styles.card, isFullyStocked && styles.cardFullyStocked]}>
      {/* ── Match badge ───────────────────────────────────────────────── */}
      <View style={styles.matchBannerRow}>
        <View style={[styles.matchBadge, isFullyStocked ? styles.matchBadgeFull : styles.matchBadgePartial]}>
          <Ionicons
            name={isFullyStocked ? 'checkmark-circle' : 'alert-circle-outline'}
            size={14}
            color={isFullyStocked ? Colors.success : Colors.warning}
          />
          <Text style={[styles.matchBadgeText, isFullyStocked ? styles.matchBadgeTextFull : styles.matchBadgeTextPartial]}>
            {isFullyStocked
              ? `All ${item.matchCount} medicines in stock`
              : `${item.matchCount} of ${item.totalRequested} in stock`}
          </Text>
        </View>
        <View style={styles.distancePill}>
          <Ionicons name="location-outline" size={10} color={Colors.primary} />
          <Text style={styles.distanceText}>
            {item.distanceKm < 1
              ? `${Math.round(item.distanceKm * 1000)} m`
              : `${item.distanceKm} km`}
          </Text>
        </View>
      </View>

      {/* ── Pharmacy name ────────────────────────────────────────────── */}
      <View style={styles.pharmacyRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.pharmacyName} numberOfLines={1}>{item.pharmacyName}</Text>
          <Text style={styles.branchName} numberOfLines={1}>{item.branchName}</Text>
        </View>
        {item.isVerified && (
          <Ionicons name="checkmark-circle" size={16} color={Colors.primary} />
        )}
      </View>

      <Text style={styles.address} numberOfLines={1}>
        {item.address}, {item.city}
      </Text>

      {/* ── Hours ─────────────────────────────────────────────────────── */}
      <View style={styles.hoursRow}>
        <View style={[styles.statusDot, { backgroundColor: isOpen ? Colors.success : Colors.error }]} />
        <Text style={[styles.hoursText, { color: isOpen ? Colors.success : Colors.textMuted }]}>
          {hoursLabel}
        </Text>
      </View>

      <View style={styles.divider} />

      {/* ── Matched drugs ────────────────────────────────────────────── */}
      <Text style={styles.drugsSectionLabel}>Medicines Available</Text>
      <View style={styles.drugsWrap}>
        {item.matchedDrugs.map((drug, i) => (
          <View key={i} style={styles.drugChip}>
            <Ionicons name="checkmark-circle" size={12} color={Colors.success} />
            <Text style={styles.drugChipText} numberOfLines={1}>
              {drug.drugName}
              {drug.strength ? ` ${drug.strength}` : ''}
              {'  '}
              <Text style={styles.drugChipPrice}>${drug.pricePerPack}</Text>
            </Text>
          </View>
        ))}
        {item.missingDrugs.map((name, i) => (
          <View key={`m-${i}`} style={styles.drugChipMissing}>
            <Ionicons name="close-circle-outline" size={12} color={Colors.error} />
            <Text style={styles.drugChipTextMissing} numberOfLines={1}>{name}</Text>
            <Badge label="Not stocked" color="error" size="sm" />
          </View>
        ))}
      </View>

      {/* ── Payment methods ──────────────────────────────────────────── */}
      {item.paymentMethods.length > 0 && (
        <>
          <View style={styles.divider} />
          <Text style={styles.drugsSectionLabel}>Payment Methods</Text>
          <View style={styles.badgeRow}>
            {item.paymentMethods.map((method) => {
              const cfg = PAYMENT_CONFIG[method];
              return (
                <View key={method} style={styles.paymentBadge}>
                  <Text style={styles.paymentIcon}>{cfg?.icon ?? '💰'}</Text>
                  <Text style={styles.paymentLabel}>{cfg?.label ?? method}</Text>
                </View>
              );
            })}
          </View>
        </>
      )}

      {/* ── Medical aids ─────────────────────────────────────────────── */}
      {item.acceptedMedicalAids.length > 0 && (
        <>
          <View style={styles.divider} />
          <Text style={styles.drugsSectionLabel}>Accepted Medical Aids</Text>
          <View style={styles.badgeRow}>
            {item.acceptedMedicalAids.map((aid) => {
              const cfg = MEDICAL_AID_CONFIG[aid];
              return (
                <View key={aid} style={[styles.medAidBadge, { borderColor: cfg?.color ?? Colors.border }]}>
                  <Text style={[styles.medAidLabel, { color: cfg?.color ?? Colors.text }]}>
                    {cfg?.label ?? aid}
                  </Text>
                </View>
              );
            })}
          </View>
        </>
      )}

      <View style={styles.divider} />

      {/* ── Actions ───────────────────────────────────────────────────── */}
      <View style={styles.actionsRow}>
        <Pressable
          style={styles.iconBtn}
          onPress={() => Linking.openURL(`tel:${item.phone}`)}
          hitSlop={8}
        >
          <Ionicons name="call-outline" size={14} color={Colors.primary} />
          <Text style={styles.iconBtnText}>Call</Text>
        </Pressable>

        {item.whatsapp && (
          <Pressable
            style={styles.iconBtn}
            onPress={() => Linking.openURL(`https://wa.me/${item.whatsapp!.replace(/\D/g, '')}`)}
            hitSlop={8}
          >
            <Ionicons name="logo-whatsapp" size={14} color="#25D366" />
            <Text style={[styles.iconBtnText, { color: '#25D366' }]}>WhatsApp</Text>
          </Pressable>
        )}

        <View style={{ flex: 1 }} />

        <Pressable
          style={styles.directionsBtn}
          onPress={() => {
            const url = `geo:${item.latitude},${item.longitude}?q=${encodeURIComponent(item.branchName + ', ' + item.city)}`;
            Linking.openURL(url).catch(() =>
              Linking.openURL(`https://maps.google.com/?q=${item.latitude},${item.longitude}`),
            );
          }}
          hitSlop={6}
        >
          <Ionicons name="navigate-outline" size={13} color={Colors.primary} />
          <Text style={styles.directionsBtnText}>Directions</Text>
        </Pressable>
      </View>
    </View>
  );
}

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function MultiResultsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { drugs: drugsParam, lat: latParam, lng: lngParam } = useLocalSearchParams<{
    drugs: string;
    lat: string;
    lng: string;
  }>();

  const drugs = drugsParam ? (JSON.parse(drugsParam) as string[]) : [];
  const lat   = parseFloat(latParam  ?? '-17.8292');
  const lng   = parseFloat(lngParam  ?? '31.0522');

  const [results,  setResults]  = useState<MultiDrugBranchResult[]>([]);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState<string | null>(null);
  const [fullOnly, setFullOnly] = useState(false);

  useEffect(() => {
    if (drugs.length === 0) { setLoading(false); return; }
    searchService.searchMulti({ drugs, lat, lng })
      .then((res) => { setResults(res.results); setLoading(false); })
      .catch((e)  => { setError(e.message ?? 'Search failed'); setLoading(false); });
  }, []);

  const displayed = fullOnly
    ? results.filter((r) => r.missingDrugs.length === 0)
    : results;

  const fullyStockedCount = results.filter((r) => r.missingDrugs.length === 0).length;

  return (
    <View style={[styles.container, { paddingBottom: insets.bottom }]}>
      {/* ── Summary bar ──────────────────────────────────────────────── */}
      <View style={styles.summaryBar}>
        <View style={styles.summaryLeft}>
          <Text style={styles.summaryTitle}>
            {drugs.length} medicine{drugs.length > 1 ? 's' : ''} searched
          </Text>
          {!loading && (
            <Text style={styles.summarySub}>
              {fullyStockedCount > 0
                ? `${fullyStockedCount} pharmac${fullyStockedCount > 1 ? 'ies' : 'y'} fully stocked`
                : `${results.length} partial match${results.length !== 1 ? 'es' : ''}`}
            </Text>
          )}
        </View>
        {!loading && results.length > 0 && (
          <Pressable
            style={[styles.filterToggle, fullOnly && styles.filterToggleActive]}
            onPress={() => setFullOnly((v) => !v)}
          >
            <Ionicons
              name={fullOnly ? 'checkmark-circle' : 'filter-outline'}
              size={13}
              color={fullOnly ? Colors.primary : Colors.textMuted}
            />
            <Text style={[styles.filterToggleText, fullOnly && styles.filterToggleTextActive]}>
              Fully stocked
            </Text>
          </Pressable>
        )}
      </View>

      {/* ── Drug chips ─────────────────────────────────────────────────── */}
      <View style={styles.drugPillsRow}>
        {drugs.map((d, i) => (
          <View key={i} style={styles.drugPill}>
            <Text style={styles.drugPillText} numberOfLines={1}>{d}</Text>
          </View>
        ))}
        <Pressable style={styles.editDrugsBtn} onPress={() => router.back()} hitSlop={6}>
          <Ionicons name="pencil-outline" size={12} color={Colors.primary} />
          <Text style={styles.editDrugsText}>Edit</Text>
        </Pressable>
      </View>

      {/* ── Content ──────────────────────────────────────────────────── */}
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingText}>Searching pharmacies…</Text>
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Ionicons name="alert-circle-outline" size={40} color={Colors.error} />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : displayed.length === 0 ? (
        <View style={styles.center}>
          <Ionicons name="search-outline" size={48} color={Colors.textMuted} />
          <Text style={styles.emptyTitle}>
            {fullOnly ? 'No pharmacy stocks all these medicines' : 'No results nearby'}
          </Text>
          {fullOnly && results.length > 0 && (
            <Pressable onPress={() => setFullOnly(false)}>
              <Text style={styles.emptyAction}>Show partial matches ({results.length})</Text>
            </Pressable>
          )}
        </View>
      ) : (
        <FlatList
          data={displayed}
          keyExtractor={(item) => item.branchId}
          renderItem={({ item }) => <BranchCard item={item} />}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },

  // Summary bar
  summaryBar: {
    flexDirection:    'row',
    alignItems:       'center',
    paddingHorizontal: Spacing.md,
    paddingVertical:  Spacing.sm,
    backgroundColor:  Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  summaryLeft:   { flex: 1 },
  summaryTitle:  { fontSize: FontSize.sm, fontWeight: FontWeight.bold,  color: Colors.text },
  summarySub:    { fontSize: FontSize.xs, color: Colors.textSecondary, marginTop: 2 },

  filterToggle: {
    flexDirection:     'row',
    alignItems:        'center',
    gap:               4,
    borderWidth:       1,
    borderColor:       Colors.border,
    borderRadius:      Radius.full,
    paddingHorizontal: Spacing.sm,
    paddingVertical:   5,
  },
  filterToggleActive:     { borderColor: Colors.primary, backgroundColor: Colors.primaryMuted },
  filterToggleText:       { fontSize: FontSize.xs, color: Colors.textMuted, fontWeight: FontWeight.medium },
  filterToggleTextActive: { color: Colors.primary },

  // Drug pills
  drugPillsRow: {
    flexDirection:  'row',
    flexWrap:       'wrap',
    gap:            Spacing.xs,
    paddingHorizontal: Spacing.md,
    paddingVertical:   Spacing.xs,
    backgroundColor:   Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  drugPill: {
    backgroundColor:   Colors.primaryLight,
    borderRadius:      Radius.full,
    paddingHorizontal: Spacing.sm,
    paddingVertical:   3,
    borderWidth:       1,
    borderColor:       '#99F6E4',
  },
  drugPillText: { fontSize: FontSize.xxs, color: Colors.primaryDark, fontWeight: FontWeight.semibold },
  editDrugsBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 3,
    paddingHorizontal: Spacing.sm, paddingVertical: 3,
  },
  editDrugsText: { fontSize: FontSize.xxs, color: Colors.primary, fontWeight: FontWeight.semibold },

  // List
  list: { padding: Spacing.md, gap: Spacing.sm },

  // Center states
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.xl,
  },
  loadingText: { fontSize: FontSize.md, color: Colors.textSecondary, marginTop: Spacing.xs },
  errorText:   { fontSize: FontSize.md, color: Colors.error, textAlign: 'center' },
  emptyTitle:  { fontSize: FontSize.lg, fontWeight: FontWeight.bold, color: Colors.text, textAlign: 'center' },
  emptyAction: { fontSize: FontSize.md, color: Colors.primary, fontWeight: FontWeight.semibold, marginTop: Spacing.xs },

  // Card
  card: {
    backgroundColor: Colors.surface,
    borderRadius:    Radius.lg,
    padding:         Spacing.md,
    borderWidth:     1,
    borderColor:     Colors.border,
    ...Shadow.sm,
  },
  cardFullyStocked: {
    borderColor: '#6EE7B7',
    borderWidth: 1.5,
  },

  // Match badge
  matchBannerRow: {
    flexDirection:  'row',
    alignItems:     'center',
    justifyContent: 'space-between',
    marginBottom:   Spacing.sm,
  },
  matchBadge: {
    flexDirection:     'row',
    alignItems:        'center',
    gap:               4,
    paddingHorizontal: Spacing.sm,
    paddingVertical:   4,
    borderRadius:      Radius.full,
    borderWidth:       1,
  },
  matchBadgeFull:    { backgroundColor: Colors.successLight, borderColor: '#6EE7B7' },
  matchBadgePartial: { backgroundColor: Colors.warningLight, borderColor: '#FDE68A' },
  matchBadgeText:     { fontSize: FontSize.xxs, fontWeight: FontWeight.bold },
  matchBadgeTextFull: { color: Colors.success },
  matchBadgeTextPartial: { color: Colors.warningDark },

  distancePill: {
    flexDirection:     'row',
    alignItems:        'center',
    gap:               3,
    backgroundColor:   Colors.primaryMuted,
    borderRadius:      Radius.full,
    paddingHorizontal: Spacing.sm,
    paddingVertical:   3,
    borderWidth:       1,
    borderColor:       '#99F6E4',
  },
  distanceText: { fontSize: FontSize.xxs, color: Colors.primaryDark, fontWeight: FontWeight.semibold },

  pharmacyRow:  { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.xs, marginBottom: 2 },
  pharmacyName: { fontSize: FontSize.md, fontWeight: FontWeight.bold, color: Colors.text },
  branchName:   { fontSize: FontSize.xs, color: Colors.textSecondary, marginTop: 1 },
  address:      { fontSize: FontSize.xs, color: Colors.textMuted, marginBottom: Spacing.xs, lineHeight: LineHeight.xs },

  hoursRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  statusDot: { width: 6, height: 6, borderRadius: 3, flexShrink: 0 },
  hoursText: { fontSize: FontSize.xs, fontWeight: FontWeight.medium, flex: 1 },

  divider: { height: 1, backgroundColor: Colors.borderLight, marginVertical: Spacing.sm },

  drugsSectionLabel: {
    fontSize:      FontSize.xxs,
    fontWeight:    FontWeight.bold,
    color:         Colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.7,
    marginBottom:  Spacing.xs,
  },
  drugsWrap: { gap: Spacing.xs },
  drugChip: {
    flexDirection: 'row',
    alignItems:    'center',
    gap:           Spacing.xs,
    backgroundColor: Colors.successLight,
    borderRadius:  Radius.sm,
    paddingHorizontal: Spacing.sm,
    paddingVertical:   5,
    borderWidth:   1,
    borderColor:   '#6EE7B7',
  },
  drugChipText: { flex: 1, fontSize: FontSize.sm, color: Colors.text, fontWeight: FontWeight.medium },
  drugChipPrice: { color: Colors.primaryDark, fontWeight: FontWeight.bold },
  drugChipMissing: {
    flexDirection: 'row',
    alignItems:    'center',
    gap:           Spacing.xs,
    backgroundColor: '#FEF2F2',
    borderRadius:  Radius.sm,
    paddingHorizontal: Spacing.sm,
    paddingVertical:   5,
    borderWidth:   1,
    borderColor:   '#FECACA',
  },
  drugChipTextMissing: { flex: 1, fontSize: FontSize.sm, color: Colors.error },

  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.xs },
  paymentBadge: {
    flexDirection:     'row',
    alignItems:        'center',
    gap:               4,
    backgroundColor:   Colors.surface,
    borderWidth:       1,
    borderColor:       Colors.border,
    borderRadius:      Radius.full,
    paddingHorizontal: Spacing.sm,
    paddingVertical:   4,
  },
  paymentIcon:  { fontSize: 12 },
  paymentLabel: { fontSize: FontSize.xs, color: Colors.text, fontWeight: FontWeight.semibold },

  medAidBadge: {
    borderWidth:       1,
    borderRadius:      Radius.sm,
    paddingHorizontal: Spacing.sm,
    paddingVertical:   4,
    backgroundColor:   Colors.surface,
  },
  medAidLabel: { fontSize: FontSize.xs, fontWeight: FontWeight.bold },

  // Actions
  actionsRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs },
  iconBtn: {
    flexDirection:     'row',
    alignItems:        'center',
    gap:               3,
    borderWidth:       1,
    borderColor:       Colors.border,
    borderRadius:      Radius.sm,
    paddingHorizontal: Spacing.sm + 1,
    paddingVertical:   Spacing.xs + 3,
    backgroundColor:   Colors.surface,
  },
  iconBtnText: { fontSize: FontSize.xs, color: Colors.primary, fontWeight: FontWeight.medium },
  directionsBtn: {
    flexDirection:     'row',
    alignItems:        'center',
    gap:               4,
    borderWidth:       1,
    borderColor:       Colors.border,
    borderRadius:      Radius.sm,
    paddingHorizontal: Spacing.sm + 2,
    paddingVertical:   Spacing.xs + 3,
    backgroundColor:   Colors.surface,
  },
  directionsBtnText: { fontSize: FontSize.xs, color: Colors.primary, fontWeight: FontWeight.medium },
});
