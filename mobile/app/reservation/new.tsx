import { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/context/auth.context';
import { reservationsService } from '@/services/reservations.service';
import { Reservation } from '@/types';
import { Colors, FontSize, FontWeight, Radius, Shadow, Spacing } from '@/constants/theme';

const MAX_PACKS  = 10;
const HOLD_HOURS = 4;

function formatForm(form: string) {
  return form.charAt(0) + form.slice(1).toLowerCase().replace(/_/g, ' ');
}

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function ReservationScreen() {
  const router  = useRouter();
  const insets  = useSafeAreaInsets();
  const qc      = useQueryClient();
  const { user } = useAuth();

  const {
    inventoryItemId,
    drugName,
    strength,
    form,
    pricePerPack,
    packSize,
    unit,
    branchId,
    branchName,
    pharmacyName,
  } = useLocalSearchParams<{
    inventoryItemId: string;
    drugName:        string;
    strength:        string;
    form:            string;
    pricePerPack:    string;
    packSize:        string;
    unit:            string;
    branchId:        string;
    branchName:      string;
    pharmacyName:    string;
  }>();

  // ── Form state ──────────────────────────────────────────────────────────
  const [quantity,  setQuantity]  = useState(1);
  const [notes,     setNotes]     = useState('');
  const [contactName,  setContactName]  = useState(
    user ? `${user.firstName} ${user.lastName}` : '',
  );
  const [contactPhone, setContactPhone] = useState(user?.phone ?? '');

  // ── Success state ───────────────────────────────────────────────────────
  const [confirmed, setConfirmed] = useState<Reservation | null>(null);

  // ── Derived ─────────────────────────────────────────────────────────────
  const totalPrice = (parseFloat(pricePerPack) * quantity).toFixed(2);
  const expiresAt  = new Date(Date.now() + HOLD_HOURS * 3600_000);
  const expiresStr = expiresAt.toLocaleTimeString('en-ZW', {
    hour: '2-digit', minute: '2-digit',
  });

  const { mutate: submit, isPending } = useMutation({
    mutationFn: () =>
      reservationsService.create({
        branchId:        branchId!,
        inventoryItemId: inventoryItemId!,
        quantityPacks:   quantity,
        notes:           notes.trim() || undefined,
      }),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['reservations'] });
      setConfirmed(res);
    },
    onError: (e: Error) => Alert.alert('Reservation Failed', e.message),
  });

  const handleSubmit = () => {
    if (!contactName.trim()) {
      Alert.alert('Name required', 'Please enter your name for the reservation.');
      return;
    }
    submit();
  };

  const incrementQty = () => setQuantity((q) => Math.min(q + 1, MAX_PACKS));
  const decrementQty = () => setQuantity((q) => Math.max(q - 1, 1));

  // ── Success view ─────────────────────────────────────────────────────────
  if (confirmed) {
    return (
      <SuccessView
        reservation={confirmed}
        drugName={drugName!}
        branchName={branchName!}
        pharmacyName={pharmacyName!}
        expiresStr={expiresStr}
        onDone={() => {
          router.back();
          router.back(); // pop back past pharmacy detail too
        }}
      />
    );
  }

  // ── Reservation form ─────────────────────────────────────────────────────
  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        style={styles.container}
        contentContainerStyle={{ paddingBottom: insets.bottom + Spacing.xxl }}
        keyboardShouldPersistTaps="handled"
      >
        {/* ── Drug summary header ───────────────────────────────────────── */}
        <View style={styles.header}>
          <Text style={styles.headerEyebrow}>You're reserving</Text>
          <Text style={styles.headerDrug}>{drugName}</Text>
          <Text style={styles.headerMeta}>
            {formatForm(form!)} · {strength} · {packSize} {unit}/pack
          </Text>
          <View style={styles.headerPharmacyRow}>
            <Ionicons name="business-outline" size={13} color="rgba(255,255,255,0.65)" />
            <Text style={styles.headerPharmacy}>
              {pharmacyName}  ·  {branchName}
            </Text>
          </View>
        </View>

        {/* ── Contact details ───────────────────────────────────────────── */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Your contact details</Text>
          <Text style={styles.sectionHint}>
            The pharmacy will use these to confirm your reservation.
          </Text>

          <View style={styles.fieldWrap}>
            <Text style={styles.fieldLabel}>Full name *</Text>
            <View style={styles.fieldRow}>
              <Ionicons name="person-outline" size={16} color={Colors.textMuted} />
              <TextInput
                style={styles.fieldInput}
                value={contactName}
                onChangeText={setContactName}
                placeholder="Your name"
                placeholderTextColor={Colors.textMuted}
                autoCapitalize="words"
                returnKeyType="next"
              />
            </View>
          </View>

          <View style={styles.fieldWrap}>
            <Text style={styles.fieldLabel}>Phone number</Text>
            <View style={styles.fieldRow}>
              <Ionicons name="call-outline" size={16} color={Colors.textMuted} />
              <TextInput
                style={styles.fieldInput}
                value={contactPhone}
                onChangeText={setContactPhone}
                placeholder="+263 7X XXX XXXX"
                placeholderTextColor={Colors.textMuted}
                keyboardType="phone-pad"
                returnKeyType="done"
              />
            </View>
          </View>
        </View>

        {/* ── Quantity picker ───────────────────────────────────────────── */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Number of packs</Text>
          <View style={styles.qtyRow}>
            <Pressable
              style={[styles.qtyBtn, quantity <= 1 && styles.qtyBtnDisabled]}
              onPress={decrementQty}
              disabled={quantity <= 1}
            >
              <Ionicons
                name="remove"
                size={20}
                color={quantity <= 1 ? Colors.textMuted : Colors.primary}
              />
            </Pressable>

            <Text style={styles.qtyValue}>{quantity}</Text>

            <Pressable
              style={[styles.qtyBtn, quantity >= MAX_PACKS && styles.qtyBtnDisabled]}
              onPress={incrementQty}
              disabled={quantity >= MAX_PACKS}
            >
              <Ionicons
                name="add"
                size={20}
                color={quantity >= MAX_PACKS ? Colors.textMuted : Colors.primary}
              />
            </Pressable>

            <Text style={styles.qtyHint}>max {MAX_PACKS} packs</Text>
          </View>
        </View>

        {/* ── Notes for pharmacy ────────────────────────────────────────── */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Note for pharmacy <Text style={styles.optional}>(optional)</Text></Text>
          <TextInput
            style={styles.notesInput}
            placeholder="e.g. Please keep refrigerated / I'll collect after 3pm"
            placeholderTextColor={Colors.textMuted}
            multiline
            numberOfLines={3}
            value={notes}
            onChangeText={setNotes}
            maxLength={500}
            textAlignVertical="top"
          />
          <Text style={styles.charCount}>{notes.length}/500</Text>
        </View>

        {/* ── Price summary ─────────────────────────────────────────────── */}
        <View style={styles.priceCard}>
          <Text style={styles.priceCardTitle}>Price estimate</Text>
          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>Price per pack</Text>
            <Text style={styles.priceValue}>${pricePerPack}</Text>
          </View>
          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>Quantity</Text>
            <Text style={styles.priceValue}>× {quantity} pack{quantity !== 1 ? 's' : ''}</Text>
          </View>
          <View style={[styles.priceRow, styles.priceTotalRow]}>
            <Text style={styles.priceTotalLabel}>Total (estimate)</Text>
            <Text style={styles.priceTotalValue}>${totalPrice}</Text>
          </View>
          <Text style={styles.priceDisclaimer}>
            Final price confirmed at the pharmacy. Payment is made in person.
          </Text>
        </View>

        {/* ── Hold expiry notice ────────────────────────────────────────── */}
        <View style={styles.notice}>
          <Ionicons name="time-outline" size={16} color={Colors.warning} style={{ marginTop: 1 }} />
          <Text style={styles.noticeText}>
            Hold expires in{' '}
            <Text style={styles.noticeBold}>{HOLD_HOURS} hours</Text>
            {' '}(at {expiresStr}). The pharmacy will release your hold if you don't collect in time.
          </Text>
        </View>

        {/* ── Submit ────────────────────────────────────────────────────── */}
        <Pressable
          style={[styles.submitBtn, isPending && styles.submitBtnDisabled]}
          onPress={handleSubmit}
          disabled={isPending}
        >
          <Ionicons name="calendar-outline" size={20} color="#fff" />
          <Text style={styles.submitBtnText}>
            {isPending ? 'Placing Reservation…' : 'Confirm Reservation'}
          </Text>
        </Pressable>

        <Text style={styles.footerNote}>
          By reserving you agree to collect within {HOLD_HOURS} hours or the hold will be released automatically.
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// ─── Success view ─────────────────────────────────────────────────────────────

function SuccessView({
  reservation,
  drugName,
  branchName,
  pharmacyName,
  expiresStr,
  onDone,
}: {
  reservation:  Reservation;
  drugName:     string;
  branchName:   string;
  pharmacyName: string;
  expiresStr:   string;
  onDone:       () => void;
}) {
  const insets = useSafeAreaInsets();
  const refNum = reservation.id.slice(-8).toUpperCase();

  return (
    <ScrollView
      style={successStyles.container}
      contentContainerStyle={[
        successStyles.content,
        { paddingBottom: insets.bottom + Spacing.xxl },
      ]}
    >
      {/* ── Checkmark hero ─────────────────────────────────────────────── */}
      <View style={successStyles.hero}>
        <View style={successStyles.checkWrap}>
          <Ionicons name="checkmark" size={44} color="#fff" />
        </View>
        <Text style={successStyles.heroTitle}>Reservation Placed!</Text>
        <Text style={successStyles.heroSub}>
          Your medicine has been held at {branchName}.
        </Text>
      </View>

      {/* ── Reference number ─────────────────────────────────────────── */}
      <View style={successStyles.refCard}>
        <Text style={successStyles.refLabel}>RESERVATION REFERENCE</Text>
        <Text style={successStyles.refNumber}>{refNum}</Text>
        <Text style={successStyles.refSub}>Show this to the pharmacist when you arrive</Text>
      </View>

      {/* ── Details card ─────────────────────────────────────────────── */}
      <View style={successStyles.detailsCard}>
        <DetailRow icon="medical-outline"  label="Medicine"  value={drugName} />
        <DetailRow icon="layers-outline"   label="Quantity"  value={`${reservation.quantityPacks} pack${reservation.quantityPacks !== 1 ? 's' : ''}`} />
        <DetailRow icon="pricetag-outline" label="Price"     value={`$${reservation.priceSnapshot} / pack`} />
        <DetailRow icon="business-outline" label="Pharmacy"  value={`${pharmacyName}, ${branchName}`} />
        <DetailRow
          icon="time-outline"
          label="Hold until"
          value={expiresStr}
          warn
        />
      </View>

      {/* ── Reminder ─────────────────────────────────────────────────── */}
      <View style={successStyles.reminder}>
        <Ionicons name="information-circle-outline" size={16} color={Colors.info} style={{ marginTop: 1 }} />
        <Text style={successStyles.reminderText}>
          Bring a valid ID and your payment. The pharmacy may call you to confirm before you arrive.
        </Text>
      </View>

      {/* ── CTA ──────────────────────────────────────────────────────── */}
      <Pressable style={successStyles.doneBtn} onPress={onDone}>
        <Text style={successStyles.doneBtnText}>Done</Text>
      </Pressable>
    </ScrollView>
  );
}

function DetailRow({
  icon, label, value, warn = false,
}: {
  icon:   React.ComponentProps<typeof Ionicons>['name'];
  label:  string;
  value:  string;
  warn?:  boolean;
}) {
  return (
    <View style={successStyles.detailRow}>
      <Ionicons name={icon} size={15} color={warn ? Colors.warning : Colors.textMuted} />
      <Text style={successStyles.detailLabel}>{label}</Text>
      <Text style={[successStyles.detailValue, warn && successStyles.detailValueWarn]}>
        {value}
      </Text>
    </View>
  );
}

// ─── Styles — main form ───────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },

  // Header
  header: {
    backgroundColor:   Colors.primary,
    padding:           Spacing.lg,
    paddingTop:        Spacing.xl,
    gap:               Spacing.xs,
  },
  headerEyebrow: {
    fontSize:      FontSize.xs,
    color:         'rgba(255,255,255,0.65)',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  headerDrug: {
    fontSize:   FontSize.xl,
    fontWeight: FontWeight.bold,
    color:      '#fff',
  },
  headerMeta: {
    fontSize: FontSize.sm,
    color:    'rgba(255,255,255,0.8)',
  },
  headerPharmacyRow: {
    flexDirection: 'row',
    alignItems:    'center',
    gap:           Spacing.xs,
    marginTop:     Spacing.xs,
  },
  headerPharmacy: {
    fontSize: FontSize.sm,
    color:    'rgba(255,255,255,0.65)',
  },

  // Sections
  section: {
    backgroundColor: Colors.surface,
    marginTop:       Spacing.sm,
    padding:         Spacing.md,
    gap:             Spacing.sm,
  },
  sectionTitle: {
    fontSize:   FontSize.sm,
    fontWeight: FontWeight.semibold,
    color:      Colors.text,
  },
  sectionHint: {
    fontSize:  FontSize.xs,
    color:     Colors.textMuted,
    marginTop: -Spacing.xs,
  },
  optional: {
    fontSize:   FontSize.xs,
    fontWeight: FontWeight.regular,
    color:      Colors.textMuted,
  },

  // Contact fields
  fieldWrap: { gap: 4 },
  fieldLabel: {
    fontSize:   FontSize.xs,
    color:      Colors.textSecondary,
    fontWeight: FontWeight.medium,
  },
  fieldRow: {
    flexDirection: 'row',
    alignItems:    'center',
    gap:           Spacing.sm,
    borderWidth:   1.5,
    borderColor:   Colors.border,
    borderRadius:  Radius.md,
    paddingHorizontal: Spacing.sm + 2,
    paddingVertical:   Spacing.xs + 2,
    backgroundColor:   Colors.background,
  },
  fieldInput: {
    flex:     1,
    fontSize: FontSize.md,
    color:    Colors.text,
    paddingVertical: 2,
  },

  // Quantity
  qtyRow: {
    flexDirection: 'row',
    alignItems:    'center',
    gap:           Spacing.md,
  },
  qtyBtn: {
    width:          44,
    height:         44,
    borderRadius:   Radius.md,
    borderWidth:    1.5,
    borderColor:    Colors.primary,
    justifyContent: 'center',
    alignItems:     'center',
  },
  qtyBtnDisabled: { borderColor: Colors.border },
  qtyValue: {
    fontSize:   FontSize.xl,
    fontWeight: FontWeight.bold,
    color:      Colors.text,
    width:      40,
    textAlign:  'center',
  },
  qtyHint: { fontSize: FontSize.xs, color: Colors.textMuted },

  // Notes
  notesInput: {
    borderWidth:   1.5,
    borderColor:   Colors.border,
    borderRadius:  Radius.md,
    padding:       Spacing.md,
    fontSize:      FontSize.md,
    color:         Colors.text,
    minHeight:     90,
  },
  charCount: {
    fontSize:  FontSize.xs,
    color:     Colors.textMuted,
    textAlign: 'right',
  },

  // Price card
  priceCard: {
    backgroundColor: Colors.surface,
    marginTop:       Spacing.sm,
    padding:         Spacing.md,
    gap:             Spacing.sm,
  },
  priceCardTitle: {
    fontSize:      FontSize.xs,
    fontWeight:    FontWeight.bold,
    color:         Colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom:  Spacing.xs,
  },
  priceRow: {
    flexDirection:  'row',
    justifyContent: 'space-between',
    alignItems:     'center',
  },
  priceLabel: { fontSize: FontSize.sm, color: Colors.textSecondary },
  priceValue: {
    fontSize:   FontSize.sm,
    color:      Colors.text,
    fontWeight: FontWeight.medium,
  },
  priceTotalRow: {
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop:     Spacing.sm,
  },
  priceTotalLabel: {
    fontSize:   FontSize.md,
    fontWeight: FontWeight.bold,
    color:      Colors.text,
  },
  priceTotalValue: {
    fontSize:   FontSize.xl,
    fontWeight: FontWeight.bold,
    color:      Colors.primary,
  },
  priceDisclaimer: {
    fontSize:  FontSize.xs,
    color:     Colors.textMuted,
    marginTop: Spacing.xs,
  },

  // Hold notice
  notice: {
    flexDirection:     'row',
    alignItems:        'flex-start',
    gap:               Spacing.xs,
    backgroundColor:   Colors.warningLight,
    margin:            Spacing.md,
    borderRadius:      Radius.md,
    padding:           Spacing.md,
  },
  noticeText: {
    flex:       1,
    fontSize:   FontSize.sm,
    color:      '#92400E',
    lineHeight: FontSize.sm * 1.55,
  },
  noticeBold: { fontWeight: FontWeight.bold },

  // Submit button
  submitBtn: {
    flexDirection:    'row',
    alignItems:       'center',
    justifyContent:   'center',
    gap:              Spacing.sm,
    backgroundColor:  Colors.primary,
    borderRadius:     Radius.lg,
    paddingVertical:  Spacing.md + 2,
    marginHorizontal: Spacing.md,
    ...Shadow.md,
  },
  submitBtnDisabled: { opacity: 0.6 },
  submitBtnText: {
    fontSize:   FontSize.lg,
    fontWeight: FontWeight.bold,
    color:      '#fff',
  },

  footerNote: {
    textAlign:         'center',
    fontSize:          FontSize.xs,
    color:             Colors.textMuted,
    marginTop:         Spacing.md,
    paddingHorizontal: Spacing.xl,
    lineHeight:        FontSize.xs * 1.6,
  },
});

// ─── Styles — success view ────────────────────────────────────────────────────

const successStyles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content:   { padding: Spacing.md },

  hero: {
    alignItems:        'center',
    paddingVertical:   Spacing.xl,
    paddingHorizontal: Spacing.lg,
    gap:               Spacing.sm,
  },
  checkWrap: {
    width:           80,
    height:          80,
    borderRadius:    40,
    backgroundColor: Colors.success,
    alignItems:      'center',
    justifyContent:  'center',
    marginBottom:    Spacing.sm,
    ...Shadow.md,
  },
  heroTitle: {
    fontSize:   FontSize.xxl,
    fontWeight: FontWeight.bold,
    color:      Colors.text,
  },
  heroSub: {
    fontSize:  FontSize.md,
    color:     Colors.textSecondary,
    textAlign: 'center',
  },

  refCard: {
    backgroundColor:   Colors.primaryMuted,
    borderRadius:      Radius.lg,
    padding:           Spacing.lg,
    alignItems:        'center',
    borderWidth:       1.5,
    borderColor:       Colors.primaryLight,
    marginBottom:      Spacing.md,
    gap:               Spacing.xs,
  },
  refLabel: {
    fontSize:      FontSize.xxs,
    fontWeight:    FontWeight.bold,
    color:         Colors.primary,
    letterSpacing: 1.2,
  },
  refNumber: {
    fontSize:      32,
    fontWeight:    FontWeight.bold,
    color:         Colors.primaryDark,
    letterSpacing: 4,
  },
  refSub: {
    fontSize:  FontSize.xs,
    color:     Colors.textSecondary,
    textAlign: 'center',
  },

  detailsCard: {
    backgroundColor: Colors.surface,
    borderRadius:    Radius.lg,
    padding:         Spacing.md,
    borderWidth:     1,
    borderColor:     Colors.border,
    marginBottom:    Spacing.md,
    gap:             2,
  },
  detailRow: {
    flexDirection:   'row',
    alignItems:      'center',
    gap:             Spacing.sm,
    paddingVertical: Spacing.xs + 2,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  detailLabel: {
    fontSize: FontSize.sm,
    color:    Colors.textSecondary,
    width:    80,
  },
  detailValue: {
    flex:       1,
    fontSize:   FontSize.sm,
    color:      Colors.text,
    fontWeight: FontWeight.medium,
    textAlign:  'right',
  },
  detailValueWarn: { color: Colors.warning, fontWeight: FontWeight.bold },

  reminder: {
    flexDirection:   'row',
    alignItems:      'flex-start',
    gap:             Spacing.xs,
    backgroundColor: Colors.infoLight,
    borderRadius:    Radius.md,
    padding:         Spacing.md,
    marginBottom:    Spacing.lg,
  },
  reminderText: {
    flex:       1,
    fontSize:   FontSize.sm,
    color:      '#1E40AF',
    lineHeight: FontSize.sm * 1.55,
  },

  doneBtn: {
    backgroundColor:  Colors.primary,
    borderRadius:     Radius.lg,
    paddingVertical:  Spacing.md + 2,
    alignItems:       'center',
    ...Shadow.md,
  },
  doneBtnText: {
    fontSize:   FontSize.lg,
    fontWeight: FontWeight.bold,
    color:      '#fff',
  },
});
