import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/context/auth.context';
import { Badge } from '@/components/ui/Badge';
import { DrugSearchResult } from '@/types';
import {
  Colors, FontSize, FontWeight, LineHeight, Radius, Shadow, Spacing,
} from '@/constants/theme';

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
  CIMAS:        { label: 'CIMAS',        color: '#0891B2' },
  PSMAS:        { label: 'PSMAS',        color: '#7C3AED' },
  NSSA:         { label: 'NSSA',         color: '#059669' },
  FIRST_MUTUAL: { label: 'First Mutual', color: '#D97706' },
  ZB_HEALTH:    { label: 'ZB Health',    color: '#1D4ED8' },
  GEMS:         { label: 'GEMS',         color: '#DC2626' },
  MEDTECH:      { label: 'Medtech',      color: '#7C3AED' },
};

function getOpenStatus(r: DrugSearchResult) {
  if (r.isOpen24h) return { label: 'Open 24 hours', open: true };
  const now  = new Date();
  const hhmm = (s: string) => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
  const cur  = now.getHours() * 60 + now.getMinutes();
  const open = cur >= hhmm(r.openingTime) && cur < hhmm(r.closingTime);
  return {
    label: open
      ? `Open now  ·  closes ${r.closingTime}`
      : `Closed  ·  opens ${r.openingTime}`,
    open,
  };
}

export default function PharmacyDetailScreen() {
  const router   = useRouter();
  const insets   = useSafeAreaInsets();
  const { user } = useAuth();
  const { data: rawData } = useLocalSearchParams<{ data: string }>();

  const result: DrugSearchResult | null = rawData ? JSON.parse(rawData) : null;

  if (!result) {
    return (
      <View style={styles.center}>
        <View style={styles.errorIconWrap}>
          <Ionicons name="alert-circle-outline" size={32} color={Colors.textMuted} />
        </View>
        <Text style={styles.errorTitle}>Not Available</Text>
        <Text style={styles.errorText}>Pharmacy information could not be loaded.</Text>
      </View>
    );
  }

  const { label: hoursLabel, open: isOpenNow } = getOpenStatus(result);

  const openMaps = () => {
    const url = `geo:${result.latitude},${result.longitude}?q=${encodeURIComponent(result.branchName + ', ' + result.city)}`;
    Linking.openURL(url).catch(() =>
      Linking.openURL(`https://maps.google.com/?q=${result.latitude},${result.longitude}`),
    );
  };

  const openReservation = () => {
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
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ paddingBottom: insets.bottom + Spacing.xxl }}
      showsVerticalScrollIndicator={false}
    >
      {/* ── Branch header ─────────────────────────────────────────────── */}
      <View style={styles.header}>
        <View style={styles.heroDeco} />
        <View style={styles.headerTopRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.pharmacyName} numberOfLines={2}>
              {result.pharmacyName}
            </Text>
            <Text style={styles.branchName}>{result.branchName}</Text>
          </View>
          {result.isVerified && (
            <View style={styles.verifiedBadge}>
              <Ionicons name="checkmark-circle" size={13} color={Colors.primary} />
              <Text style={styles.verifiedText}>Verified</Text>
            </View>
          )}
        </View>

        <View style={styles.addressRow}>
          <Ionicons name="location-outline" size={13} color="rgba(255,255,255,0.65)" />
          <Text style={styles.address}>{result.address}, {result.city}</Text>
        </View>

        <View style={styles.badgeRow}>
          <View style={styles.distancePill}>
            <Ionicons name="navigate-outline" size={11} color={Colors.primary} />
            <Text style={styles.distancePillText}>{result.distanceKm} km away</Text>
          </View>
          <Badge
            label={hoursLabel}
            color={isOpenNow ? 'success' : 'neutral'}
            dot
            size="sm"
          />
        </View>
      </View>

      {/* ── Action buttons ────────────────────────────────────────────── */}
      <View style={styles.actionsCard}>
        <Pressable
          style={({ pressed }) => [styles.actionBtn, pressed && styles.actionBtnPressed]}
          onPress={() => Linking.openURL(`tel:${result.phone}`)}
        >
          <View style={[styles.actionIconWrap, { backgroundColor: Colors.primaryLight }]}>
            <Ionicons name="call" size={18} color={Colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.actionLabel}>Call</Text>
            <Text style={styles.actionValue}>{result.phone}</Text>
          </View>
          <Ionicons name="chevron-forward" size={14} color={Colors.textMuted} />
        </Pressable>

        {result.whatsapp && (
          <>
            <View style={styles.actionDivider} />
            <Pressable
              style={({ pressed }) => [styles.actionBtn, pressed && styles.actionBtnPressed]}
              onPress={() => {
                const num = result.whatsapp!.replace(/\D/g, '');
                Linking.openURL(`https://wa.me/${num}`);
              }}
            >
              <View style={[styles.actionIconWrap, { backgroundColor: '#DCFCE7' }]}>
                <Ionicons name="logo-whatsapp" size={18} color="#16A34A" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.actionLabel}>WhatsApp</Text>
                <Text style={styles.actionValue}>{result.whatsapp}</Text>
              </View>
              <Ionicons name="chevron-forward" size={14} color={Colors.textMuted} />
            </Pressable>
          </>
        )}

        <View style={styles.actionDivider} />

        <Pressable
          style={({ pressed }) => [styles.actionBtn, pressed && styles.actionBtnPressed]}
          onPress={openMaps}
        >
          <View style={[styles.actionIconWrap, { backgroundColor: '#EFF6FF' }]}>
            <Ionicons name="map-outline" size={18} color={Colors.info} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.actionLabel}>Directions</Text>
            <Text style={styles.actionValue}>Open in Maps</Text>
          </View>
          <Ionicons name="chevron-forward" size={14} color={Colors.textMuted} />
        </Pressable>
      </View>

      {/* ── Drug & inventory card ─────────────────────────────────────── */}
      <View style={styles.drugCard}>
        <Text style={styles.sectionLabel}>Medicine in Stock</Text>

        <View style={styles.drugHeader}>
          <View style={{ flex: 1, marginRight: Spacing.sm }}>
            <Text style={styles.drugName}>{result.drugName}</Text>
            {result.brandName && (
              <Text style={styles.brandLabel}>Brand: {result.brandName}</Text>
            )}
          </View>
          <Badge
            label={result.inStock ? 'In Stock' : 'Out of Stock'}
            color={result.inStock ? 'success' : 'neutral'}
            dot
            size="md"
          />
        </View>

        <View style={styles.drugMeta}>
          <MetaRow icon="flask-outline"    label="Form"
            value={result.form.charAt(0) + result.form.slice(1).toLowerCase().replace(/_/g, ' ')} />
          {!!result.strength && (
            <MetaRow icon="resize-outline"   label="Strength" value={result.strength} />
          )}
          <MetaRow icon="layers-outline"   label="Pack"     value={`${result.packSize} ${result.unit}`} />
          <MetaRow icon="pricetag-outline" label="Category" value={result.category} />
          {result.requiresPrescription && (
            <MetaRow icon="document-text-outline" label="Prescription" value="Required" warn />
          )}
        </View>

        {result.requiresPrescription && (
          <View style={styles.rxBanner}>
            <Ionicons name="document-text-outline" size={14} color={Colors.warningDark} />
            <Text style={styles.rxBannerText}>
              A valid prescription is required to collect this medicine.
            </Text>
          </View>
        )}

        <View style={styles.priceBox}>
          <Text style={styles.priceLabel}>Price per pack</Text>
          <Text style={styles.priceValue}>${result.pricePerPack}</Text>
          {result.pricePerUnit && (
            <Text style={styles.priceUnit}>${result.pricePerUnit} per {result.unit}</Text>
          )}
        </View>
      </View>

      {/* ── Payment methods ───────────────────────────────────────────── */}
      {result.paymentMethods && result.paymentMethods.length > 0 && (
        <View style={styles.infoCard}>
          <Text style={styles.sectionLabel}>Payment Methods</Text>
          <View style={styles.badgeRow}>
            {result.paymentMethods.map((method) => {
              const cfg = PAYMENT_CONFIG[method];
              return (
                <View key={method} style={styles.paymentBadge}>
                  <Text style={styles.paymentIcon}>{cfg?.icon ?? '💰'}</Text>
                  <Text style={styles.paymentLabel}>{cfg?.label ?? method}</Text>
                </View>
              );
            })}
          </View>
        </View>
      )}

      {/* ── Medical aids ──────────────────────────────────────────────── */}
      {result.acceptedMedicalAids && result.acceptedMedicalAids.length > 0 && (
        <View style={styles.infoCard}>
          <Text style={styles.sectionLabel}>Accepted Medical Aids</Text>
          <View style={styles.badgeRow}>
            {result.acceptedMedicalAids.map((aid) => {
              const cfg = MEDICAL_AID_CONFIG[aid];
              return (
                <View key={aid} style={[styles.medAidBadge, { borderColor: cfg?.color ?? Colors.border }]}>
                  <Ionicons name="shield-checkmark-outline" size={12} color={cfg?.color ?? Colors.textMuted} />
                  <Text style={[styles.medAidLabel, { color: cfg?.color ?? Colors.text }]}>
                    {cfg?.label ?? aid}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>
      )}

      {/* ── Reserve CTA ───────────────────────────────────────────────── */}
      {user ? (
        <Pressable
          style={({ pressed }) => [
            styles.reserveBtn,
            !result.inStock && styles.reserveBtnDisabled,
            pressed && result.inStock && { opacity: 0.88 },
          ]}
          onPress={openReservation}
          disabled={!result.inStock}
        >
          <Ionicons
            name={result.inStock ? 'calendar-outline' : 'close-circle-outline'}
            size={20}
            color="#fff"
          />
          <Text style={styles.reserveBtnText}>
            {result.inStock ? 'Reserve This Medicine' : 'Out of Stock'}
          </Text>
        </Pressable>
      ) : (
        <Pressable
          style={({ pressed }) => [styles.signInCta, pressed && { opacity: 0.85 }]}
          onPress={() => router.push('/(auth)/login')}
        >
          <Ionicons name="lock-closed-outline" size={16} color={Colors.primary} />
          <Text style={styles.signInCtaText}>Sign in to reserve this medicine</Text>
          <Ionicons name="arrow-forward" size={14} color={Colors.primary} />
        </Pressable>
      )}
    </ScrollView>
  );
}

// ─── MetaRow ──────────────────────────────────────────────────────────────────

function MetaRow({
  icon, label, value, warn = false,
}: { icon: React.ComponentProps<typeof Ionicons>['name']; label: string; value: string; warn?: boolean }) {
  return (
    <View style={metaStyles.row}>
      <Ionicons name={icon} size={14} color={warn ? Colors.warning : Colors.textMuted} style={{ flexShrink: 0 }} />
      <Text style={metaStyles.label}>{label}</Text>
      <Text style={[metaStyles.value, warn && metaStyles.valueWarn]} numberOfLines={2}>{value}</Text>
    </View>
  );
}

const metaStyles = StyleSheet.create({
  row: {
    flexDirection:  'row',
    alignItems:     'center',
    gap:            Spacing.xs,
    paddingVertical: Spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  label:     { fontSize: FontSize.sm, color: Colors.textSecondary, width: 90, flexShrink: 0 },
  value:     { fontSize: FontSize.sm, color: Colors.text, fontWeight: FontWeight.medium, flex: 1 },
  valueWarn: { color: Colors.warningDark, fontWeight: FontWeight.semibold },
});

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },

  center: {
    flex:            1,
    justifyContent:  'center',
    alignItems:      'center',
    padding:         Spacing.xl,
    gap:             Spacing.sm,
    backgroundColor: Colors.background,
  },
  errorIconWrap: {
    width:           72,
    height:          72,
    borderRadius:    36,
    backgroundColor: Colors.borderLight,
    borderWidth:     1,
    borderColor:     Colors.border,
    justifyContent:  'center',
    alignItems:      'center',
    marginBottom:    Spacing.xs,
  },
  errorTitle: { fontSize: FontSize.lg, fontWeight: FontWeight.bold, color: Colors.text },
  errorText:  { fontSize: FontSize.sm, color: Colors.textSecondary, textAlign: 'center', lineHeight: LineHeight.sm },

  // ── Header ────────────────────────────────────────────────────────────────
  header: {
    backgroundColor: Colors.primary,
    paddingHorizontal: Spacing.md,
    paddingTop:      Spacing.md,
    paddingBottom:   Spacing.lg,
    gap:             Spacing.sm,
    overflow:        'hidden',
    position:        'relative',
  },
  heroDeco: {
    position:        'absolute',
    top:             -50,
    right:           -30,
    width:           140,
    height:          140,
    borderRadius:    70,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  headerTopRow: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.sm },
  pharmacyName: {
    fontSize:      FontSize.xl,
    fontWeight:    FontWeight.bold,
    color:         '#fff',
    lineHeight:    LineHeight.xl,
    letterSpacing: -0.2,
  },
  branchName: { fontSize: FontSize.sm, color: 'rgba(255,255,255,0.75)', marginTop: 2 },
  verifiedBadge: {
    flexDirection:     'row',
    alignItems:        'center',
    gap:               4,
    backgroundColor:   'rgba(255,255,255,0.18)',
    borderWidth:       1,
    borderColor:       'rgba(255,255,255,0.3)',
    paddingHorizontal: Spacing.sm,
    paddingVertical:   4,
    borderRadius:      Radius.full,
    flexShrink:        0,
  },
  verifiedText: { fontSize: FontSize.xxs, color: '#fff', fontWeight: FontWeight.semibold },
  addressRow:   { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs },
  address:      { fontSize: FontSize.sm, color: 'rgba(255,255,255,0.75)', flex: 1 },
  badgeRow:     { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, flexWrap: 'wrap' },
  distancePill: {
    flexDirection:     'row',
    alignItems:        'center',
    gap:               4,
    backgroundColor:   'rgba(255,255,255,0.15)',
    borderWidth:       1,
    borderColor:       'rgba(255,255,255,0.25)',
    paddingHorizontal: Spacing.sm,
    paddingVertical:   4,
    borderRadius:      Radius.full,
  },
  distancePillText: { fontSize: FontSize.xs, color: '#fff', fontWeight: FontWeight.semibold },

  // ── Actions card ──────────────────────────────────────────────────────────
  actionsCard: {
    margin:          Spacing.md,
    backgroundColor: Colors.surface,
    borderRadius:    Radius.lg,
    borderWidth:     1,
    borderColor:     Colors.border,
    ...Shadow.sm,
    overflow:        'hidden',
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems:    'center',
    gap:           Spacing.sm,
    padding:       Spacing.md,
  },
  actionBtnPressed: { backgroundColor: Colors.borderLight },
  actionIconWrap: {
    width:         38,
    height:        38,
    borderRadius:  Radius.md,
    justifyContent: 'center',
    alignItems:    'center',
    flexShrink:    0,
  },
  actionLabel: { fontSize: FontSize.xs, color: Colors.textSecondary, marginBottom: 2 },
  actionValue: {
    fontSize:   FontSize.sm,
    color:      Colors.text,
    fontWeight: FontWeight.medium,
  },
  actionDivider: { height: 1, backgroundColor: Colors.borderLight, marginHorizontal: Spacing.md },

  // ── Drug card ─────────────────────────────────────────────────────────────
  drugCard: {
    marginHorizontal: Spacing.md,
    marginBottom:     Spacing.md,
    backgroundColor:  Colors.surface,
    borderRadius:     Radius.lg,
    padding:          Spacing.md,
    borderWidth:      1,
    borderColor:      Colors.border,
    ...Shadow.sm,
  },
  sectionLabel: {
    fontSize:      FontSize.xs,
    fontWeight:    FontWeight.bold,
    color:         Colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom:  Spacing.sm,
  },
  drugHeader: {
    flexDirection: 'row',
    alignItems:    'flex-start',
    marginBottom:  Spacing.sm,
  },
  drugName: {
    fontSize:   FontSize.lg,
    fontWeight: FontWeight.bold,
    color:      Colors.text,
    lineHeight: LineHeight.lg,
    marginBottom: 2,
  },
  brandLabel:  { fontSize: FontSize.xs, color: Colors.textSecondary },
  drugMeta:    { marginBottom: Spacing.md },

  rxBanner: {
    flexDirection:   'row',
    alignItems:      'flex-start',
    gap:             Spacing.xs,
    backgroundColor: Colors.warningLight,
    borderWidth:     1,
    borderColor:     '#FDE68A',
    borderRadius:    Radius.sm,
    padding:         Spacing.sm,
    marginBottom:    Spacing.md,
  },
  rxBannerText: {
    flex:       1,
    fontSize:   FontSize.xs,
    color:      Colors.warningDark,
    fontWeight: FontWeight.semibold,
    lineHeight: LineHeight.xs,
  },

  priceBox: {
    backgroundColor: Colors.primaryMuted,
    borderRadius:    Radius.md,
    borderWidth:     1,
    borderColor:     '#99F6E4',
    padding:         Spacing.md,
    alignItems:      'center',
  },
  priceLabel: {
    fontSize:      FontSize.xxs,
    color:         Colors.primaryDark,
    fontWeight:    FontWeight.bold,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  priceValue: {
    fontSize:   32,
    fontWeight: FontWeight.bold,
    color:      Colors.primaryDark,
    marginTop:  4,
    letterSpacing: -0.5,
  },
  priceUnit: { fontSize: FontSize.xs, color: Colors.textSecondary, marginTop: 4 },

  // ── Payment / Medical Aids ────────────────────────────────────────────────
  infoCard: {
    marginHorizontal: Spacing.md,
    marginBottom:     Spacing.md,
    backgroundColor:  Colors.surface,
    borderRadius:     Radius.lg,
    padding:          Spacing.md,
    borderWidth:      1,
    borderColor:      Colors.border,
    ...Shadow.sm,
    gap:              Spacing.sm,
  },
  paymentBadge: {
    flexDirection:     'row',
    alignItems:        'center',
    gap:               4,
    backgroundColor:   Colors.surface,
    borderWidth:       1,
    borderColor:       Colors.border,
    borderRadius:      Radius.full,
    paddingHorizontal: Spacing.sm,
    paddingVertical:   5,
  },
  paymentIcon:  { fontSize: 14 },
  paymentLabel: { fontSize: FontSize.sm, color: Colors.text, fontWeight: FontWeight.semibold },
  medAidBadge: {
    flexDirection:     'row',
    alignItems:        'center',
    gap:               4,
    borderWidth:       1,
    borderRadius:      Radius.sm,
    paddingHorizontal: Spacing.sm,
    paddingVertical:   5,
    backgroundColor:   Colors.surface,
  },
  medAidLabel: { fontSize: FontSize.sm, fontWeight: FontWeight.bold },

  // ── Reserve CTA ───────────────────────────────────────────────────────────
  reserveBtn: {
    flexDirection:    'row',
    alignItems:       'center',
    justifyContent:   'center',
    gap:              Spacing.sm,
    backgroundColor:  Colors.primary,
    borderRadius:     Radius.lg,
    paddingVertical:  Spacing.md + 4,
    marginHorizontal: Spacing.md,
    ...Shadow.md,
  },
  reserveBtnDisabled: { backgroundColor: Colors.textMuted, ...Shadow.xs },
  reserveBtnText: {
    fontSize:   FontSize.lg,
    fontWeight: FontWeight.bold,
    color:      '#fff',
    letterSpacing: -0.2,
  },

  signInCta: {
    flexDirection:    'row',
    alignItems:       'center',
    justifyContent:   'center',
    gap:              Spacing.xs,
    backgroundColor:  Colors.primaryMuted,
    borderWidth:      1.5,
    borderColor:      Colors.primary,
    borderRadius:     Radius.lg,
    paddingVertical:  Spacing.md,
    marginHorizontal: Spacing.md,
  },
  signInCtaText: {
    fontSize:   FontSize.md,
    color:      Colors.primary,
    fontWeight: FontWeight.semibold,
  },
});
