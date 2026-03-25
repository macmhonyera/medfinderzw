import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { DrugSearchResult } from '@/types';
import { Badge } from '@/components/ui/Badge';
import { formatDistance } from '@/utils/distance';
import {
  Colors, FontSize, FontWeight, LineHeight, Radius, Shadow, Spacing,
} from '@/constants/theme';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatForm(form: string): string {
  return form.charAt(0) + form.slice(1).toLowerCase().replace(/_/g, ' ');
}

function getOpenStatus(r: DrugSearchResult): { label: string; open: boolean } {
  if (r.isOpen24h) return { label: 'Open 24 hours', open: true };
  const hhmm = (s: string) => {
    const [h, m] = s.split(':').map(Number);
    return h * 60 + m;
  };
  const now = new Date();
  const cur = now.getHours() * 60 + now.getMinutes();
  const open = cur >= hhmm(r.openingTime) && cur < hhmm(r.closingTime);
  return {
    label: open
      ? `Open · closes ${r.closingTime}`
      : `Closed · opens ${r.openingTime}`,
    open,
  };
}

// ─── Component ────────────────────────────────────────────────────────────────

interface Props {
  result: DrugSearchResult;
}

export function SearchResultCard({ result }: Props) {
  const router = useRouter();
  const { label: hoursLabel, open: isOpen } = getOpenStatus(result);

  const distanceLabel = formatDistance(result.distanceKm);

  const openDetail = () =>
    router.push({
      pathname: '/pharmacy/[id]',
      params:   { id: result.branchId, data: JSON.stringify(result) },
    });

  const openReservation = () =>
    router.push({
      pathname: '/reservation/new',
      params: {
        inventoryItemId: result.inventoryItemId,
        drugName:        result.drugName,
        strength:        result.strength,
        form:            result.form,
        pricePerPack:    result.pricePerPack,
        packSize:        String(result.packSize),
        unit:            result.unit,
        branchId:        result.branchId,
        branchName:      result.branchName,
        pharmacyName:    result.pharmacyName,
      },
    });

  return (
    <Pressable style={styles.card} onPress={openDetail}>

      {/* ── Drug + stock ──────────────────────────────────────────────────── */}
      <View style={styles.topRow}>
        <View style={styles.drugInfo}>
          <Text style={styles.drugName} numberOfLines={1}>{result.drugName}</Text>
          <Text style={styles.drugMeta}>
            {formatForm(result.form)}{result.strength ? ` · ${result.strength}` : ''}
            {result.brandName ? ` · ${result.brandName}` : ''}
          </Text>
        </View>
        <Badge
          label={result.inStock ? 'In Stock' : 'Out of Stock'}
          color={result.inStock ? 'success' : 'neutral'}
          dot
          size="md"
        />
      </View>

      {/* ── Alias / flag chips ────────────────────────────────────────────── */}
      {(result.aliasNames.length > 0 || result.requiresPrescription || result.isControlled) && (
        <View style={styles.chipRow}>
          {result.aliasNames.slice(0, 3).map((alias) => (
            <Badge key={alias} label={alias} color="primary" size="sm" />
          ))}
          {result.requiresPrescription && (
            <Badge label="Rx required" color="warning" size="sm" />
          )}
          {result.isControlled && (
            <Badge label="Controlled" color="error" size="sm" />
          )}
        </View>
      )}

      {/* ── Price + distance ──────────────────────────────────────────────── */}
      <View style={styles.priceDistanceRow}>
        <View style={styles.priceBlock}>
          <Text style={styles.price}>${result.pricePerPack}</Text>
          <Text style={styles.priceDetail}>
            pack of {result.packSize} {result.unit}
            {result.pricePerUnit ? ` · $${result.pricePerUnit}/${result.unit}` : ''}
          </Text>
        </View>
        <View style={styles.distancePill}>
          <Ionicons name="location-outline" size={11} color={Colors.primary} />
          <Text style={styles.distanceText}>{distanceLabel}</Text>
        </View>
      </View>

      <View style={styles.divider} />

      {/* ── Pharmacy + hours ──────────────────────────────────────────────── */}
      <View style={styles.pharmacyRow}>
        <Text style={styles.pharmacyName} numberOfLines={1}>
          {result.pharmacyName}
        </Text>
        {result.isVerified && (
          <Ionicons name="checkmark-circle" size={13} color={Colors.primary} />
        )}
        <Text style={styles.sep}>·</Text>
        <Text style={styles.branchName} numberOfLines={1}>
          {result.branchName}
        </Text>
      </View>

      <Text style={styles.address} numberOfLines={1}>
        {result.address}, {result.city}
      </Text>

      <View style={styles.hoursRow}>
        <View
          style={[
            styles.statusDot,
            { backgroundColor: isOpen ? Colors.success : Colors.error },
          ]}
        />
        <Text
          style={[styles.hoursText, { color: isOpen ? Colors.success : Colors.textMuted }]}
          numberOfLines={1}
        >
          {hoursLabel}
        </Text>
      </View>

      <View style={styles.divider} />

      {/* ── Actions ───────────────────────────────────────────────────────── */}
      <View style={styles.actionsRow}>
        {/* Secondary: call */}
        <Pressable
          style={styles.iconBtn}
          onPress={() => Linking.openURL(`tel:${result.phone}`)}
          hitSlop={8}
        >
          <Ionicons name="call-outline" size={14} color={Colors.primary} />
          <Text style={styles.iconBtnText}>Call</Text>
        </Pressable>

        {/* Secondary: WhatsApp */}
        {result.whatsapp && (
          <Pressable
            style={styles.iconBtn}
            onPress={() =>
              Linking.openURL(
                `https://wa.me/${result.whatsapp!.replace(/\D/g, '')}`,
              )
            }
            hitSlop={8}
          >
            <Ionicons name="logo-whatsapp" size={14} color="#25D366" />
            <Text style={[styles.iconBtnText, { color: '#25D366' }]}>
              WhatsApp
            </Text>
          </Pressable>
        )}

        <View style={{ flex: 1 }} />

        {/* Secondary: details */}
        <Pressable style={styles.detailBtn} onPress={openDetail} hitSlop={6}>
          <Text style={styles.detailBtnText}>Details</Text>
        </Pressable>

        {/* Primary: reserve */}
        <Pressable
          style={[
            styles.reserveBtn,
            !result.inStock && styles.reserveBtnDisabled,
          ]}
          onPress={openReservation}
          disabled={!result.inStock}
        >
          <Ionicons name="calendar-outline" size={13} color="#fff" />
          <Text style={styles.reserveBtnText}>
            {result.inStock ? 'Reserve' : 'Unavailable'}
          </Text>
        </Pressable>
      </View>
    </Pressable>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius:    Radius.lg,
    padding:         Spacing.md,
    borderWidth:     1,
    borderColor:     Colors.border,
    ...Shadow.sm,
  },

  // Top row
  topRow: {
    flexDirection: 'row',
    alignItems:    'flex-start',
    marginBottom:  Spacing.xs,
    gap:           Spacing.sm,
  },
  drugInfo: { flex: 1 },
  drugName: {
    fontSize:   FontSize.lg,
    fontWeight: FontWeight.bold,
    color:      Colors.text,
    lineHeight: LineHeight.lg,
  },
  drugMeta: {
    fontSize:  FontSize.sm,
    color:     Colors.textSecondary,
    marginTop: 2,
  },

  chipRow: {
    flexDirection: 'row',
    flexWrap:      'wrap',
    gap:           Spacing.xxs + 2,
    marginBottom:  Spacing.sm,
  },

  // Price + distance row
  priceDistanceRow: {
    flexDirection:  'row',
    alignItems:     'flex-end',
    justifyContent: 'space-between',
    marginTop:      Spacing.xs,
    marginBottom:   Spacing.sm,
  },
  priceBlock: { flex: 1 },
  price: {
    fontSize:   FontSize.xxl,
    fontWeight: FontWeight.bold,
    color:      Colors.text,
    lineHeight: FontSize.xxl * 1.1,
  },
  priceDetail: {
    fontSize:  FontSize.xs,
    color:     Colors.textMuted,
    marginTop: 2,
  },
  distancePill: {
    flexDirection:     'row',
    alignItems:        'center',
    backgroundColor:   Colors.primaryMuted,
    borderRadius:      Radius.full,
    paddingHorizontal: Spacing.sm,
    paddingVertical:   3,
    gap:               3,
    flexShrink:        0,
    borderWidth:       1,
    borderColor:       '#99F6E4',
  },
  distanceText: {
    fontSize:   FontSize.xxs,
    color:      Colors.primaryDark,
    fontWeight: FontWeight.semibold,
  },

  divider: {
    height:          1,
    backgroundColor: Colors.borderLight,
    marginVertical:  Spacing.sm,
  },

  // Pharmacy section
  pharmacyRow: {
    flexDirection: 'row',
    alignItems:    'center',
    gap:           Spacing.xs,
    marginBottom:  3,
    flexWrap:      'nowrap',
  },
  pharmacyName: {
    fontSize:   FontSize.sm,
    fontWeight: FontWeight.semibold,
    color:      Colors.text,
    flexShrink: 1,
  },
  sep:        { fontSize: FontSize.sm, color: Colors.textMuted },
  branchName: {
    fontSize:   FontSize.sm,
    color:      Colors.textSecondary,
    flex:       1,
    flexShrink: 1,
  },
  address: {
    fontSize:     FontSize.xs,
    color:        Colors.textMuted,
    marginBottom: Spacing.xs,
    lineHeight:   LineHeight.xs,
  },

  hoursRow: {
    flexDirection: 'row',
    alignItems:    'center',
    gap:           Spacing.xxs + 2,
  },
  statusDot: {
    width:        6,
    height:       6,
    borderRadius: 3,
    flexShrink:   0,
  },
  hoursText: {
    fontSize:   FontSize.xs,
    fontWeight: FontWeight.medium,
    flex:       1,
  },

  // Actions row
  actionsRow: {
    flexDirection: 'row',
    alignItems:    'center',
    gap:           Spacing.xs,
  },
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
  iconBtnText: {
    fontSize:   FontSize.xs,
    color:      Colors.primary,
    fontWeight: FontWeight.medium,
  },

  detailBtn: {
    borderWidth:       1,
    borderColor:       Colors.border,
    borderRadius:      Radius.sm,
    paddingHorizontal: Spacing.sm + 2,
    paddingVertical:   Spacing.xs + 3,
    backgroundColor:   Colors.surface,
  },
  detailBtnText: {
    fontSize:   FontSize.xs,
    color:      Colors.textSecondary,
    fontWeight: FontWeight.medium,
  },

  reserveBtn: {
    flexDirection:     'row',
    alignItems:        'center',
    gap:               4,
    backgroundColor:   Colors.primary,
    borderRadius:      Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical:   Spacing.xs + 4,
    ...Shadow.xs,
  },
  reserveBtnDisabled: { backgroundColor: Colors.textMuted },
  reserveBtnText: {
    color:      '#fff',
    fontWeight: FontWeight.bold,
    fontSize:   FontSize.sm,
  },
});
