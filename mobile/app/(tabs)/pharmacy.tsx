import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/context/auth.context';
import { inventoryService } from '@/services/inventory.service';
import { EmptyState } from '@/components/ui/EmptyState';
import { InventoryItemFull, MyBranch, MyPharmacy } from '@/types';
import { Colors, FontSize, FontWeight, Radius, Shadow, Spacing } from '@/constants/theme';

// Branch enriched with pharmacyId
type BranchOption = MyBranch & { pharmacyId: string; pharmacyName: string };

export default function PharmacyScreen() {
  const router  = useRouter();
  const insets  = useSafeAreaInsets();
  const { user } = useAuth();
  const qc      = useQueryClient();

  const isStaff = user?.role === 'PHARMACIST' || user?.role === 'ADMIN';

  const { data: pharmacies, isLoading: pharmaciesLoading } = useQuery({
    queryKey: ['my-pharmacies'],
    queryFn:  inventoryService.myPharmacies,
    enabled:  isStaff,
    staleTime: 60_000,
  });

  const branches: BranchOption[] = useMemo(
    () =>
      pharmacies?.flatMap(p =>
        p.branches.map(b => ({ ...b, pharmacyId: p.id, pharmacyName: p.name })),
      ) ?? [],
    [pharmacies],
  );

  const [selectedBranchId, setSelectedBranchId] = useState<string | null>(null);

  useEffect(() => {
    if (branches.length > 0 && !selectedBranchId) {
      setSelectedBranchId(branches[0].id);
    }
  }, [branches, selectedBranchId]);

  const selectedBranch = branches.find(b => b.id === selectedBranchId);

  const {
    data: inventory,
    isLoading: inventoryLoading,
    isRefetching,
    refetch,
  } = useQuery({
    queryKey: ['inventory', selectedBranchId],
    queryFn:  () =>
      inventoryService.list(selectedBranch!.pharmacyId, selectedBranchId!),
    enabled: !!selectedBranchId && !!selectedBranch,
    staleTime: 30_000,
  });

  const toggleMutation = useMutation({
    mutationFn: ({ itemId, inStock }: { itemId: string; inStock: boolean }) =>
      inventoryService.toggleStock(
        selectedBranch!.pharmacyId,
        selectedBranchId!,
        itemId,
        inStock,
      ),
    onMutate: async ({ itemId, inStock }) => {
      await qc.cancelQueries({ queryKey: ['inventory', selectedBranchId] });
      const prev = qc.getQueryData<InventoryItemFull[]>(['inventory', selectedBranchId]);
      qc.setQueryData<InventoryItemFull[]>(['inventory', selectedBranchId], old =>
        old?.map(item => (item.id === itemId ? { ...item, inStock } : item)) ?? [],
      );
      return { prev };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev) {
        qc.setQueryData(['inventory', selectedBranchId], ctx.prev);
      }
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ['inventory', selectedBranchId] });
    },
  });

  const handleDelete = useCallback(
    (item: InventoryItemFull) => {
      Alert.alert(
        'Remove item?',
        `Remove ${item.drug.name} ${item.strength} from inventory? This won't affect existing reservations.`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Remove',
            style: 'destructive',
            onPress: async () => {
              try {
                await inventoryService.remove(
                  selectedBranch!.pharmacyId,
                  selectedBranchId!,
                  item.id,
                );
                qc.invalidateQueries({ queryKey: ['inventory', selectedBranchId] });
              } catch {
                Alert.alert('Error', 'Could not remove item. Please try again.');
              }
            },
          },
        ],
      );
    },
    [selectedBranch, selectedBranchId, qc],
  );

  if (!isStaff) {
    return (
      <EmptyState
        emoji="🔒"
        title="Pharmacist access only"
        description="This section is for pharmacy staff managing their inventory."
      />
    );
  }

  if (pharmaciesLoading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  if (branches.length === 0) {
    return (
      <EmptyState
        emoji="🏥"
        title="No pharmacy assigned"
        description="Contact your administrator to be added to a pharmacy."
      />
    );
  }

  const inStockCount = inventory?.filter(i => i.inStock).length ?? 0;
  const totalCount   = inventory?.length ?? 0;

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* ── Branch selector ───────────────────────────────────────────────── */}
      {branches.length > 1 && (
        <View style={styles.branchBar}>
          <FlatList
            data={branches}
            horizontal
            showsHorizontalScrollIndicator={false}
            keyExtractor={b => b.id}
            contentContainerStyle={styles.branchScroll}
            renderItem={({ item: b }) => (
              <Pressable
                style={[
                  styles.branchChip,
                  b.id === selectedBranchId && styles.branchChipActive,
                ]}
                onPress={() => setSelectedBranchId(b.id)}
              >
                <Text
                  style={[
                    styles.branchChipText,
                    b.id === selectedBranchId && styles.branchChipTextActive,
                  ]}
                >
                  {b.name}
                </Text>
              </Pressable>
            )}
          />
        </View>
      )}

      {/* ── Summary bar ────────────────────────────────────────────────────── */}
      {selectedBranch && (
        <View style={styles.summaryBar}>
          <View>
            <Text style={styles.summaryBranchName}>{selectedBranch.name}</Text>
            <Text style={styles.summarySubtitle}>{selectedBranch.pharmacyName}</Text>
          </View>
          <View style={styles.summaryStats}>
            <Text style={styles.statText}>
              <Text style={styles.statNum}>{inStockCount}</Text> in stock
            </Text>
            <Text style={styles.statDivider}>·</Text>
            <Text style={styles.statText}>
              <Text style={styles.statNum}>{totalCount}</Text> total
            </Text>
          </View>
        </View>
      )}

      {/* ── Inventory list ─────────────────────────────────────────────────── */}
      {inventoryLoading && !inventory ? (
        <View style={styles.centered}>
          <ActivityIndicator color={Colors.primary} />
        </View>
      ) : (
        <FlatList
          data={inventory ?? []}
          keyExtractor={item => item.id}
          contentContainerStyle={{ paddingBottom: insets.bottom + 80 }}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={refetch}
              tintColor={Colors.primary}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyList}>
              <Ionicons name="cube-outline" size={36} color={Colors.textMuted} />
              <Text style={styles.emptyListText}>No inventory items yet</Text>
              <Text style={styles.emptyListSub}>Tap + to add your first item</Text>
            </View>
          }
          renderItem={({ item }) => (
            <InventoryRow
              item={item}
              onToggle={inStock => toggleMutation.mutate({ itemId: item.id, inStock })}
              onEdit={() =>
                router.push({
                  pathname: '/inventory/edit',
                  params: {
                    pharmacyId: selectedBranch!.pharmacyId,
                    branchId:   selectedBranchId!,
                    item:       JSON.stringify(item),
                  },
                })
              }
              onDelete={() => handleDelete(item)}
            />
          )}
        />
      )}

      {/* ── FAB: Add item ──────────────────────────────────────────────────── */}
      <Pressable
        style={[styles.fab, { bottom: insets.bottom + Spacing.lg }]}
        onPress={() =>
          router.push({
            pathname: '/inventory/new',
            params: {
              pharmacyId: selectedBranch!.pharmacyId,
              branchId:   selectedBranchId!,
            },
          })
        }
      >
        <Ionicons name="add" size={28} color="#fff" />
      </Pressable>
    </View>
  );
}

// ─── Inventory Row ────────────────────────────────────────────────────────────

function InventoryRow({
  item,
  onToggle,
  onEdit,
  onDelete,
}: {
  item:     InventoryItemFull;
  onToggle: (inStock: boolean) => void;
  onEdit:   () => void;
  onDelete: () => void;
}) {
  const flags = [
    item.drug.requiresPrescription && 'Rx',
    item.drug.isControlled && 'Controlled',
  ].filter((f): f is string => Boolean(f));

  const expiryLabel =
    item.expiryYear
      ? `Exp ${item.expiryMonth ? `${item.expiryMonth}/` : ''}${item.expiryYear}`
      : null;

  return (
    <Pressable style={styles.row} onPress={onEdit}>
      <View style={styles.rowMain}>
        {/* Drug info */}
        <View style={styles.rowLeft}>
          <Text style={styles.rowDrugName} numberOfLines={1}>
            {item.drug.name}
            {item.brandName ? ` (${item.brandName})` : ''}
          </Text>
          <Text style={styles.rowMeta}>
            {item.form.toLowerCase().replace('_', ' ')} · {item.strength} · {item.packSize} {item.unit}s/pack
          </Text>
          <View style={styles.rowTagRow}>
            <Text style={styles.rowQty}>{item.quantityPacks} packs</Text>
            {expiryLabel && <Text style={styles.rowExpiry}>{expiryLabel}</Text>}
            {flags.map(f => (
              <View key={f} style={styles.flagBadge}>
                <Text style={styles.flagText}>{f}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Price + toggle */}
        <View style={styles.rowRight}>
          <Text style={styles.rowPrice}>${parseFloat(item.pricePerPack).toFixed(2)}</Text>
          <Switch
            value={item.inStock}
            onValueChange={onToggle}
            trackColor={{ false: Colors.border, true: Colors.primaryLight }}
            thumbColor={item.inStock ? Colors.primary : Colors.textMuted}
          />
        </View>
      </View>

      {/* Actions */}
      <View style={styles.rowActions}>
        <Pressable style={styles.rowActionBtn} onPress={onEdit}>
          <Ionicons name="pencil-outline" size={14} color={Colors.primary} />
          <Text style={styles.rowActionText}>Edit</Text>
        </Pressable>
        <Pressable style={[styles.rowActionBtn, styles.rowActionDanger]} onPress={onDelete}>
          <Ionicons name="trash-outline" size={14} color={Colors.error} />
          <Text style={[styles.rowActionText, { color: Colors.error }]}>Remove</Text>
        </Pressable>
      </View>
    </Pressable>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container:  { flex: 1, backgroundColor: Colors.background },
  centered:   { flex: 1, justifyContent: 'center', alignItems: 'center' },

  // Branch selector
  branchBar: {
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  branchScroll: {
    paddingHorizontal: Spacing.md,
    paddingVertical:   Spacing.sm,
    gap:               Spacing.xs,
  },
  branchChip: {
    paddingHorizontal: Spacing.md,
    paddingVertical:   Spacing.xs,
    borderRadius:      Radius.full,
    borderWidth:       1.5,
    borderColor:       Colors.border,
    backgroundColor:   Colors.background,
  },
  branchChipActive: {
    borderColor:     Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  branchChipText:       { fontSize: FontSize.sm, color: Colors.textSecondary },
  branchChipTextActive: { color: Colors.primaryDark, fontWeight: FontWeight.semibold },

  // Summary bar
  summaryBar: {
    flexDirection:     'row',
    justifyContent:    'space-between',
    alignItems:        'center',
    paddingHorizontal: Spacing.md,
    paddingVertical:   Spacing.sm,
    backgroundColor:   Colors.primary,
  },
  summaryBranchName: { color: '#fff', fontWeight: FontWeight.bold, fontSize: FontSize.md },
  summarySubtitle:   { color: 'rgba(255,255,255,0.7)', fontSize: FontSize.xs, marginTop: 1 },
  summaryStats:      { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs },
  statText:          { fontSize: FontSize.xs, color: 'rgba(255,255,255,0.85)' },
  statNum:           { fontWeight: FontWeight.bold, color: '#fff' },
  statDivider:       { color: 'rgba(255,255,255,0.4)', fontSize: FontSize.xs },

  // Inventory row
  row: {
    backgroundColor: Colors.surface,
    marginHorizontal: Spacing.md,
    marginTop:        Spacing.sm,
    borderRadius:     Radius.lg,
    borderWidth:      1,
    borderColor:      Colors.border,
    overflow:         'hidden',
    ...Shadow.xs,
  },
  rowMain: {
    flexDirection:   'row',
    alignItems:      'flex-start',
    gap:             Spacing.sm,
    padding:         Spacing.md,
  },
  rowLeft:     { flex: 1 },
  rowDrugName: {
    fontSize:   FontSize.md,
    fontWeight: FontWeight.semibold,
    color:      Colors.text,
    marginBottom: 2,
  },
  rowMeta:  { fontSize: FontSize.xs, color: Colors.textSecondary, marginBottom: Spacing.xs },
  rowTagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, alignItems: 'center' },
  rowQty:    { fontSize: FontSize.xs, color: Colors.textMuted },
  rowExpiry: { fontSize: FontSize.xs, color: Colors.warning },
  flagBadge: {
    backgroundColor:  Colors.warningLight,
    paddingHorizontal: 5,
    paddingVertical:   1,
    borderRadius:      Radius.sm,
  },
  flagText: { fontSize: FontSize.xxs, color: '#92400E', fontWeight: FontWeight.semibold },

  rowRight: {
    alignItems:  'flex-end',
    gap:         Spacing.xs,
    paddingTop:  2,
  },
  rowPrice: { fontSize: FontSize.lg, fontWeight: FontWeight.bold, color: Colors.primary },

  rowActions: {
    flexDirection:  'row',
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
  },
  rowActionBtn: {
    flex:            1,
    flexDirection:   'row',
    alignItems:      'center',
    justifyContent:  'center',
    gap:             4,
    paddingVertical: Spacing.sm,
  },
  rowActionDanger: {
    borderLeftWidth: 1,
    borderLeftColor: Colors.borderLight,
  },
  rowActionText: { fontSize: FontSize.xs, color: Colors.primary, fontWeight: FontWeight.medium },

  // Empty
  emptyList: {
    alignItems:     'center',
    paddingTop:     Spacing.xxl * 2,
    paddingBottom:  Spacing.xxl,
    gap:            Spacing.sm,
  },
  emptyListText: { fontSize: FontSize.md, fontWeight: FontWeight.semibold, color: Colors.textSecondary },
  emptyListSub:  { fontSize: FontSize.sm, color: Colors.textMuted },

  // FAB
  fab: {
    position:        'absolute',
    right:           Spacing.lg,
    width:           56,
    height:          56,
    borderRadius:    28,
    backgroundColor: Colors.primary,
    justifyContent:  'center',
    alignItems:      'center',
    ...Shadow.md,
  },
});
