import { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useQueryClient } from '@tanstack/react-query';
import { inventoryService } from '@/services/inventory.service';
import { InventoryItemFull } from '@/types';
import { Colors, FontSize, FontWeight, Radius, Spacing } from '@/constants/theme';

export default function EditInventoryScreen() {
  const router  = useRouter();
  const insets  = useSafeAreaInsets();
  const qc      = useQueryClient();

  const { pharmacyId, branchId, item: itemJson } = useLocalSearchParams<{
    pharmacyId: string;
    branchId:   string;
    item:       string;
  }>();

  const item = JSON.parse(itemJson) as InventoryItemFull;

  // Editable fields
  const [brandName,    setBrandName]    = useState(item.brandName ?? '');
  const [pricePerPack, setPricePerPack] = useState(parseFloat(item.pricePerPack).toFixed(2));
  const [quantityPacks,setQuantityPacks]= useState(String(item.quantityPacks));
  const [packSize,     setPackSize]     = useState(String(item.packSize));
  const [inStock,      setInStock]      = useState(item.inStock);
  const [expiryYear,   setExpiryYear]   = useState(item.expiryYear ? String(item.expiryYear) : '');
  const [expiryMonth,  setExpiryMonth]  = useState(item.expiryMonth ? String(item.expiryMonth) : '');
  const [reason,       setReason]       = useState('');
  const [saving,       setSaving]       = useState(false);

  const handleSave = async () => {
    const price = parseFloat(pricePerPack);
    const qty   = parseInt(quantityPacks, 10);
    const pack  = parseInt(packSize, 10);

    if (isNaN(price) || price < 0) {
      Alert.alert('Invalid price', 'Please enter a valid price per pack.');
      return;
    }
    if (isNaN(qty) || qty < 0) {
      Alert.alert('Invalid quantity', 'Quantity must be 0 or more.');
      return;
    }
    if (isNaN(pack) || pack < 1) {
      Alert.alert('Invalid pack size', 'Pack size must be at least 1.');
      return;
    }

    try {
      setSaving(true);
      await inventoryService.upsert(pharmacyId, branchId, {
        drugId:        item.drugId,
        brandName:     brandName.trim() || undefined,
        form:          item.form,
        strength:      item.strength,
        packSize:      pack,
        unit:          item.unit,
        pricePerPack:  price,
        quantityPacks: qty,
        inStock,
        expiryYear:    expiryYear  ? parseInt(expiryYear, 10)  : undefined,
        expiryMonth:   expiryMonth ? parseInt(expiryMonth, 10) : undefined,
        reason:        reason.trim() || undefined,
      });
      qc.invalidateQueries({ queryKey: ['inventory', branchId] });
      router.back();
    } catch (err: any) {
      Alert.alert('Save failed', err?.response?.data?.message ?? 'Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        style={styles.container}
        contentContainerStyle={{ paddingBottom: insets.bottom + Spacing.xxl }}
        keyboardShouldPersistTaps="handled"
      >
        {/* ── Drug info (read-only) ────────────────────────────────────────── */}
        <View style={styles.infoCard}>
          <Text style={styles.infoCardLabel}>EDITING</Text>
          <Text style={styles.infoCardDrug}>{item.drug.name}</Text>
          <Text style={styles.infoCardMeta}>
            {item.form.toLowerCase().replace('_', ' ')} · {item.strength}
          </Text>
          {item.drug.requiresPrescription && (
            <View style={styles.rxBadge}>
              <Text style={styles.rxText}>Prescription required</Text>
            </View>
          )}
        </View>

        {/* ── Editable fields ─────────────────────────────────────────────── */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Stock & Pricing</Text>

          <View style={styles.row}>
            <Ionicons name="toggle-outline" size={16} color={Colors.textMuted} style={styles.rowIcon} />
            <Text style={styles.rowLabel}>In Stock</Text>
            <Switch
              value={inStock}
              onValueChange={setInStock}
              trackColor={{ false: Colors.border, true: Colors.primaryLight }}
              thumbColor={inStock ? Colors.primary : Colors.textMuted}
            />
          </View>

          <FieldRow
            icon="pricetag-outline"
            label="Price per pack (USD)"
            value={pricePerPack}
            onChangeText={setPricePerPack}
            keyboardType="decimal-pad"
            placeholder="0.00"
          />
          <FieldRow
            icon="layers-outline"
            label="Quantity in stock (packs)"
            value={quantityPacks}
            onChangeText={setQuantityPacks}
            keyboardType="number-pad"
            placeholder="0"
          />
          <FieldRow
            icon="cube-outline"
            label="Pack size (units per pack)"
            value={packSize}
            onChangeText={setPackSize}
            keyboardType="number-pad"
            placeholder="e.g. 21"
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Details</Text>

          <FieldRow
            icon="business-outline"
            label="Brand name (optional)"
            value={brandName}
            onChangeText={setBrandName}
            placeholder="Generic / leave blank"
          />

          <View style={styles.fieldRow}>
            <Ionicons name="calendar-outline" size={16} color={Colors.textMuted} style={styles.rowIcon} />
            <Text style={styles.rowLabel}>Expiry</Text>
            <TextInput
              style={[styles.input, styles.inputShort]}
              value={expiryMonth}
              onChangeText={setExpiryMonth}
              keyboardType="number-pad"
              placeholder="MM"
              maxLength={2}
            />
            <Text style={styles.expirySlash}>/</Text>
            <TextInput
              style={[styles.input, styles.inputShort]}
              value={expiryYear}
              onChangeText={setExpiryYear}
              keyboardType="number-pad"
              placeholder="YYYY"
              maxLength={4}
            />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Audit</Text>
          <View style={styles.fieldRow}>
            <Ionicons name="document-text-outline" size={16} color={Colors.textMuted} style={styles.rowIcon} />
            <TextInput
              style={[styles.input, { flex: 1 }]}
              value={reason}
              onChangeText={setReason}
              placeholder="Reason for change (optional)"
              maxLength={200}
            />
          </View>
        </View>

        {/* ── Actions ─────────────────────────────────────────────────────── */}
        <View style={styles.actions}>
          <Pressable style={styles.cancelBtn} onPress={() => router.back()}>
            <Text style={styles.cancelText}>Cancel</Text>
          </Pressable>
          <Pressable
            style={[styles.saveBtn, saving && styles.saveBtnDisabled]}
            onPress={handleSave}
            disabled={saving}
          >
            <Ionicons name="checkmark" size={18} color="#fff" />
            <Text style={styles.saveText}>{saving ? 'Saving…' : 'Save Changes'}</Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function FieldRow({
  icon,
  label,
  value,
  onChangeText,
  keyboardType = 'default',
  placeholder,
}: {
  icon:           React.ComponentProps<typeof Ionicons>['name'];
  label:          string;
  value:          string;
  onChangeText:   (v: string) => void;
  keyboardType?:  'default' | 'decimal-pad' | 'number-pad';
  placeholder?:   string;
}) {
  return (
    <View style={styles.fieldRow}>
      <Ionicons name={icon} size={16} color={Colors.textMuted} style={styles.rowIcon} />
      <Text style={styles.rowLabel}>{label}</Text>
      <TextInput
        style={[styles.input, styles.inputRight]}
        value={value}
        onChangeText={onChangeText}
        keyboardType={keyboardType}
        placeholder={placeholder}
        placeholderTextColor={Colors.textMuted}
        textAlign="right"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },

  infoCard: {
    backgroundColor: Colors.primary,
    padding:         Spacing.lg,
    gap:             Spacing.xs,
  },
  infoCardLabel: {
    fontSize:     FontSize.xxs,
    fontWeight:   FontWeight.bold,
    color:        'rgba(255,255,255,0.6)',
    letterSpacing: 1,
    marginBottom: 2,
  },
  infoCardDrug: { fontSize: FontSize.xl, fontWeight: FontWeight.bold, color: '#fff' },
  infoCardMeta: { fontSize: FontSize.sm, color: 'rgba(255,255,255,0.8)' },
  rxBadge: {
    alignSelf:        'flex-start',
    backgroundColor:  'rgba(255,255,255,0.2)',
    paddingHorizontal: Spacing.sm,
    paddingVertical:   2,
    borderRadius:      Radius.sm,
    marginTop:         Spacing.xs,
  },
  rxText: { fontSize: FontSize.xs, color: '#fff', fontWeight: FontWeight.semibold },

  section: {
    backgroundColor: Colors.surface,
    marginTop:       Spacing.md,
    marginHorizontal: Spacing.md,
    borderRadius:    Radius.lg,
    borderWidth:     1,
    borderColor:     Colors.border,
    overflow:        'hidden',
  },
  sectionTitle: {
    fontSize:        FontSize.xs,
    fontWeight:      FontWeight.bold,
    color:           Colors.textMuted,
    textTransform:   'uppercase',
    letterSpacing:   0.8,
    paddingHorizontal: Spacing.md,
    paddingTop:      Spacing.md,
    paddingBottom:   Spacing.xs,
  },

  row: {
    flexDirection:   'row',
    alignItems:      'center',
    paddingHorizontal: Spacing.md,
    paddingVertical:  Spacing.sm + 2,
    borderTopWidth:   1,
    borderTopColor:   Colors.borderLight,
    gap:              Spacing.sm,
  },
  rowIcon:  {},
  rowLabel: { flex: 1, fontSize: FontSize.sm, color: Colors.textSecondary },

  fieldRow: {
    flexDirection:   'row',
    alignItems:      'center',
    paddingHorizontal: Spacing.md,
    paddingVertical:   Spacing.sm,
    borderTopWidth:    1,
    borderTopColor:    Colors.borderLight,
    gap:               Spacing.sm,
  },
  input: {
    fontSize:    FontSize.sm,
    color:       Colors.text,
    paddingVertical: Platform.OS === 'ios' ? 4 : 2,
  },
  inputRight: { flex: 1, textAlign: 'right' },
  inputShort: { width: 52, textAlign: 'center', borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.sm, paddingHorizontal: 6 },
  expirySlash: { fontSize: FontSize.md, color: Colors.textMuted },

  actions: {
    flexDirection:   'row',
    gap:             Spacing.sm,
    margin:          Spacing.md,
    marginTop:       Spacing.lg,
  },
  cancelBtn: {
    flex:            1,
    paddingVertical: Spacing.md,
    borderRadius:    Radius.md,
    borderWidth:     1.5,
    borderColor:     Colors.border,
    alignItems:      'center',
  },
  cancelText: { fontSize: FontSize.md, color: Colors.textSecondary, fontWeight: FontWeight.medium },
  saveBtn: {
    flex:            2,
    flexDirection:   'row',
    alignItems:      'center',
    justifyContent:  'center',
    gap:             Spacing.xs,
    paddingVertical: Spacing.md,
    borderRadius:    Radius.md,
    backgroundColor: Colors.primary,
  },
  saveBtnDisabled: { opacity: 0.6 },
  saveText: { fontSize: FontSize.md, color: '#fff', fontWeight: FontWeight.bold },
});
