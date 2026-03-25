import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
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
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { inventoryService } from '@/services/inventory.service';
import { DrugCatalogItem, DrugForm, DRUG_FORMS } from '@/types';
import { Colors, FontSize, FontWeight, Radius, Shadow, Spacing } from '@/constants/theme';

const UNITS = ['tablet', 'capsule', 'bottle', 'ampoule', 'sachet', 'vial', 'strip', 'tube'] as const;

type Step = 'drug' | 'details';

export default function NewInventoryScreen() {
  const router  = useRouter();
  const insets  = useSafeAreaInsets();
  const qc      = useQueryClient();

  const { pharmacyId, branchId } = useLocalSearchParams<{
    pharmacyId: string;
    branchId:   string;
  }>();

  // ── Step 1: Drug search ──────────────────────────────────────────────────
  const [step,            setStep]            = useState<Step>('drug');
  const [drugQuery,       setDrugQuery]       = useState('');
  const [selectedDrug,    setSelectedDrug]    = useState<DrugCatalogItem | null>(null);

  // ── Step 2: Inventory details ────────────────────────────────────────────
  const [form,          setForm]          = useState<DrugForm>('TABLET');
  const [strength,      setStrength]      = useState('');
  const [packSize,      setPackSize]      = useState('');
  const [unit,          setUnit]          = useState<typeof UNITS[number]>('tablet');
  const [brandName,     setBrandName]     = useState('');
  const [pricePerPack,  setPricePerPack]  = useState('');
  const [quantityPacks, setQuantityPacks] = useState('');
  const [saving,        setSaving]        = useState(false);

  // Drug search query (only fires when we have 2+ chars)
  const { data: drugResults, isFetching: searchLoading } = useQuery({
    queryKey:  ['drug-search', drugQuery],
    queryFn:   () => inventoryService.searchDrugs(drugQuery),
    enabled:   drugQuery.trim().length >= 2,
    staleTime: 30_000,
  });

  const handleSelectDrug = useCallback((drug: DrugCatalogItem) => {
    setSelectedDrug(drug);
    setStep('details');
  }, []);

  const handleSubmit = async () => {
    const price = parseFloat(pricePerPack);
    const qty   = parseInt(quantityPacks, 10);
    const pack  = parseInt(packSize, 10);

    if (!strength.trim()) {
      Alert.alert('Missing strength', 'Enter the dosage strength, e.g. "500mg".');
      return;
    }
    if (isNaN(pack) || pack < 1) {
      Alert.alert('Invalid pack size', 'Pack size must be at least 1.');
      return;
    }
    if (isNaN(price) || price <= 0) {
      Alert.alert('Invalid price', 'Enter a price greater than zero.');
      return;
    }
    if (isNaN(qty) || qty < 0) {
      Alert.alert('Invalid quantity', 'Quantity must be 0 or more.');
      return;
    }

    try {
      setSaving(true);
      await inventoryService.upsert(pharmacyId, branchId, {
        drugId:        selectedDrug!.id,
        brandName:     brandName.trim() || undefined,
        form,
        strength:      strength.trim(),
        packSize:      pack,
        unit,
        pricePerPack:  price,
        quantityPacks: qty,
        inStock:       qty > 0,
      });
      qc.invalidateQueries({ queryKey: ['inventory', branchId] });
      router.back();
    } catch (err: any) {
      const msg = err?.response?.data?.message;
      // Unique constraint means this exact form/strength combo already exists — treat as success
      if (Array.isArray(msg) ? msg.join().includes('already') : String(msg).includes('already')) {
        Alert.alert('Already exists', 'This drug/form/strength combination is already in your inventory. Edit the existing item to update it.');
      } else {
        Alert.alert('Failed to add item', msg ?? 'Please try again.');
      }
    } finally {
      setSaving(false);
    }
  };

  // ── Render: Drug search step ──────────────────────────────────────────────

  if (step === 'drug') {
    return (
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={[styles.container, { paddingTop: insets.top }]}>
          {/* Search bar */}
          <View style={styles.searchWrap}>
            <Ionicons name="search-outline" size={18} color={Colors.textMuted} />
            <TextInput
              style={styles.searchInput}
              value={drugQuery}
              onChangeText={setDrugQuery}
              placeholder="Search drug name, e.g. Amoxicillin…"
              placeholderTextColor={Colors.textMuted}
              autoFocus
              returnKeyType="search"
            />
            {drugQuery.length > 0 && (
              <Pressable onPress={() => setDrugQuery('')} hitSlop={8}>
                <Ionicons name="close-circle" size={18} color={Colors.textMuted} />
              </Pressable>
            )}
          </View>

          {/* Results */}
          {searchLoading && drugQuery.trim().length >= 2 ? (
            <View style={styles.centered}>
              <ActivityIndicator color={Colors.primary} />
            </View>
          ) : (
            <FlatList
              data={drugResults ?? []}
              keyExtractor={d => d.id}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ paddingBottom: insets.bottom + Spacing.lg }}
              ListEmptyComponent={
                drugQuery.trim().length >= 2 ? (
                  <View style={styles.centered}>
                    <Text style={styles.emptyText}>No drugs found for "{drugQuery}"</Text>
                    <Text style={styles.emptySub}>Try a different name or ask admin to add it</Text>
                  </View>
                ) : (
                  <View style={styles.centered}>
                    <Ionicons name="search" size={40} color={Colors.borderLight} />
                    <Text style={styles.emptyText}>Type to search the drug catalogue</Text>
                  </View>
                )
              }
              renderItem={({ item: drug }) => (
                <Pressable style={styles.drugRow} onPress={() => handleSelectDrug(drug)}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.drugName}>{drug.name}</Text>
                    <Text style={styles.drugCategory}>{drug.category}</Text>
                  </View>
                  <View style={styles.drugFlags}>
                    {drug.requiresPrescription && (
                      <View style={styles.flagBadge}>
                        <Text style={styles.flagText}>Rx</Text>
                      </View>
                    )}
                    {drug.isControlled && (
                      <View style={[styles.flagBadge, styles.flagControlled]}>
                        <Text style={styles.flagText}>Controlled</Text>
                      </View>
                    )}
                    <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} />
                  </View>
                </Pressable>
              )}
            />
          )}
        </View>
      </KeyboardAvoidingView>
    );
  }

  // ── Render: Details form step ─────────────────────────────────────────────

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
        {/* Selected drug header */}
        <View style={styles.selectedDrugCard}>
          <Pressable onPress={() => setStep('drug')} style={styles.backRow}>
            <Ionicons name="arrow-back" size={16} color="rgba(255,255,255,0.8)" />
            <Text style={styles.backText}>Change drug</Text>
          </Pressable>
          <Text style={styles.selectedDrugName}>{selectedDrug!.name}</Text>
          <Text style={styles.selectedDrugCategory}>{selectedDrug!.category}</Text>
        </View>

        {/* Dosage form picker */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Dosage Form</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.formChipScroll}
          >
            {DRUG_FORMS.map(f => (
              <Pressable
                key={f}
                style={[styles.formChip, form === f && styles.formChipActive]}
                onPress={() => setForm(f)}
              >
                <Text style={[styles.formChipText, form === f && styles.formChipTextActive]}>
                  {f.replace('_', ' ')}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>

        {/* Strength + pack */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Dosage & Packaging</Text>

          <FieldInput
            icon="flask-outline"
            label="Strength"
            value={strength}
            onChangeText={setStrength}
            placeholder='e.g. "500mg" or "250mg/5ml"'
          />
          <FieldInput
            icon="cube-outline"
            label="Pack size (units)"
            value={packSize}
            onChangeText={setPackSize}
            keyboardType="number-pad"
            placeholder="e.g. 21"
          />

          {/* Unit picker */}
          <View style={styles.fieldRow}>
            <Ionicons name="leaf-outline" size={16} color={Colors.textMuted} style={styles.rowIcon} />
            <Text style={styles.rowLabel}>Unit label</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={{ flexDirection: 'row', gap: 6 }}>
                {UNITS.map(u => (
                  <Pressable
                    key={u}
                    style={[styles.unitChip, unit === u && styles.unitChipActive]}
                    onPress={() => setUnit(u)}
                  >
                    <Text style={[styles.unitChipText, unit === u && styles.unitChipTextActive]}>
                      {u}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </ScrollView>
          </View>
        </View>

        {/* Pricing & stock */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Price & Stock</Text>

          <FieldInput
            icon="pricetag-outline"
            label="Price per pack (USD)"
            value={pricePerPack}
            onChangeText={setPricePerPack}
            keyboardType="decimal-pad"
            placeholder="0.00"
          />
          <FieldInput
            icon="layers-outline"
            label="Packs in stock"
            value={quantityPacks}
            onChangeText={setQuantityPacks}
            keyboardType="number-pad"
            placeholder="0"
          />
          <FieldInput
            icon="business-outline"
            label="Brand name (optional)"
            value={brandName}
            onChangeText={setBrandName}
            placeholder="Leave blank for generic"
          />
        </View>

        {/* Actions */}
        <View style={styles.actions}>
          <Pressable style={styles.cancelBtn} onPress={() => router.back()}>
            <Text style={styles.cancelText}>Cancel</Text>
          </Pressable>
          <Pressable
            style={[styles.addBtn, saving && styles.addBtnDisabled]}
            onPress={handleSubmit}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Ionicons name="add-circle-outline" size={18} color="#fff" />
            )}
            <Text style={styles.addBtnText}>{saving ? 'Adding…' : 'Add to Inventory'}</Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function FieldInput({
  icon,
  label,
  value,
  onChangeText,
  keyboardType = 'default',
  placeholder,
}: {
  icon:          React.ComponentProps<typeof Ionicons>['name'];
  label:         string;
  value:         string;
  onChangeText:  (v: string) => void;
  keyboardType?: 'default' | 'decimal-pad' | 'number-pad';
  placeholder?:  string;
}) {
  return (
    <View style={styles.fieldRow}>
      <Ionicons name={icon} size={16} color={Colors.textMuted} style={styles.rowIcon} />
      <Text style={styles.rowLabel}>{label}</Text>
      <TextInput
        style={[styles.fieldInput, { flex: 1 }]}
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
  container:  { flex: 1, backgroundColor: Colors.background },
  centered:   { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 60, gap: Spacing.sm },

  // Drug search
  searchWrap: {
    flexDirection:   'row',
    alignItems:      'center',
    gap:             Spacing.sm,
    margin:          Spacing.md,
    paddingHorizontal: Spacing.md,
    paddingVertical:  Spacing.sm + 2,
    backgroundColor: Colors.surface,
    borderRadius:    Radius.full,
    borderWidth:     1.5,
    borderColor:     Colors.border,
    ...Shadow.sm,
  },
  searchInput: {
    flex:     1,
    fontSize: FontSize.md,
    color:    Colors.text,
  },
  drugRow: {
    flexDirection:   'row',
    alignItems:      'center',
    gap:             Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical:   Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
    backgroundColor:   Colors.surface,
  },
  drugName:     { fontSize: FontSize.md, fontWeight: FontWeight.semibold, color: Colors.text },
  drugCategory: { fontSize: FontSize.xs, color: Colors.textMuted, marginTop: 2 },
  drugFlags:    { flexDirection: 'row', alignItems: 'center', gap: 4 },
  flagBadge: {
    backgroundColor:  Colors.warningLight,
    paddingHorizontal: 5,
    paddingVertical:   2,
    borderRadius:      Radius.sm,
  },
  flagControlled: { backgroundColor: '#FEE2E2' },
  flagText: { fontSize: FontSize.xxs, color: '#92400E', fontWeight: FontWeight.semibold },
  emptyText: { fontSize: FontSize.sm, color: Colors.textSecondary, textAlign: 'center' },
  emptySub:  { fontSize: FontSize.xs, color: Colors.textMuted, textAlign: 'center' },

  // Selected drug header
  selectedDrugCard: {
    backgroundColor: Colors.primary,
    padding:         Spacing.lg,
    gap:             Spacing.xs,
  },
  backRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: Spacing.xs },
  backText: { fontSize: FontSize.xs, color: 'rgba(255,255,255,0.8)' },
  selectedDrugName:     { fontSize: FontSize.xl, fontWeight: FontWeight.bold, color: '#fff' },
  selectedDrugCategory: { fontSize: FontSize.sm, color: 'rgba(255,255,255,0.75)' },

  // Form chips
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
  formChipScroll: {
    paddingHorizontal: Spacing.md,
    paddingBottom:     Spacing.md,
    paddingTop:        Spacing.xs,
    gap:               Spacing.xs,
  },
  formChip: {
    paddingHorizontal: Spacing.sm,
    paddingVertical:   Spacing.xs,
    borderRadius:      Radius.full,
    borderWidth:       1.5,
    borderColor:       Colors.border,
    backgroundColor:   Colors.background,
  },
  formChipActive:     { borderColor: Colors.primary, backgroundColor: Colors.primaryLight },
  formChipText:       { fontSize: FontSize.xs, color: Colors.textSecondary },
  formChipTextActive: { color: Colors.primaryDark, fontWeight: FontWeight.semibold },

  // Field rows
  fieldRow: {
    flexDirection:   'row',
    alignItems:      'center',
    paddingHorizontal: Spacing.md,
    paddingVertical:   Spacing.sm,
    borderTopWidth:    1,
    borderTopColor:    Colors.borderLight,
    gap:               Spacing.sm,
  },
  rowIcon:  {},
  rowLabel: { fontSize: FontSize.sm, color: Colors.textSecondary, width: 130 },
  fieldInput: {
    fontSize:       FontSize.sm,
    color:          Colors.text,
    paddingVertical: Platform.OS === 'ios' ? 4 : 2,
  },

  // Unit chips
  unitChip: {
    paddingHorizontal: Spacing.sm,
    paddingVertical:   3,
    borderRadius:      Radius.full,
    borderWidth:       1,
    borderColor:       Colors.border,
  },
  unitChipActive:     { borderColor: Colors.primary, backgroundColor: Colors.primaryLight },
  unitChipText:       { fontSize: FontSize.xs, color: Colors.textSecondary },
  unitChipTextActive: { color: Colors.primaryDark, fontWeight: FontWeight.semibold },

  // Actions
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
  addBtn: {
    flex:            2,
    flexDirection:   'row',
    alignItems:      'center',
    justifyContent:  'center',
    gap:             Spacing.xs,
    paddingVertical: Spacing.md,
    borderRadius:    Radius.md,
    backgroundColor: Colors.primary,
  },
  addBtnDisabled: { opacity: 0.6 },
  addBtnText: { fontSize: FontSize.md, color: '#fff', fontWeight: FontWeight.bold },
});
