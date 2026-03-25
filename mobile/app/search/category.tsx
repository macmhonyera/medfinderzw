/**
 * CategoryScreen
 *
 * Reached by tapping a category card on the home screen.
 * Two sections:
 *  1. AI Advisor — patient types their symptoms, GPT-4o-mini suggests
 *     specific drug names to search for.
 *  2. Drug catalogue — all drugs in the category from the database,
 *     each tappable to open a full search-results screen.
 */
import { useState, useCallback } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useLocalSearchParams, useNavigation, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { api } from '@/lib/api';
import { aiService } from '@/services/ai.service';
import { useLocation } from '@/hooks/useLocation';
import { DrugCatalogEntry, DrugCatalogPage, DrugSuggestionResult } from '@/types';
import {
  Colors, FontSize, FontWeight, LineHeight, Radius, Shadow, Spacing,
} from '@/constants/theme';

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function CategoryScreen() {
  const router     = useRouter();
  const navigation = useNavigation();
  const insets     = useSafeAreaInsets();
  const { lat, lng } = useLocation();

  const params = useLocalSearchParams<{
    label:    string;   // e.g. "Antibiotics"
    category: string;  // e.g. "antibiotic"  (used for DB query)
    color:    string;  // hex accent colour
  }>();

  useEffect(() => {
    navigation.setOptions({ title: params.label ?? 'Browse' });
  }, [params.label]);

  // ── Drug catalogue ─────────────────────────────────────────────────────────
  const { data, isLoading: drugsLoading } = useQuery<DrugCatalogPage>({
    queryKey: ['drugs-category', params.category],
    queryFn:  async () => {
      const res = await api.get<DrugCatalogPage>('/drugs', {
        params: { category: params.category, limit: 50 },
      });
      return res.data;
    },
    enabled:   !!params.category,
    staleTime: 5 * 60_000,
  });

  const drugs = data?.items ?? [];

  // ── AI advisor ─────────────────────────────────────────────────────────────
  const [symptoms,    setSymptoms]    = useState('');
  const [aiResult,    setAiResult]    = useState<DrugSuggestionResult | null>(null);
  const [aiLoading,   setAiLoading]   = useState(false);
  const [aiError,     setAiError]     = useState<string | null>(null);

  const askAI = useCallback(async () => {
    const trimmed = symptoms.trim();
    if (trimmed.length < 3) return;
    setAiLoading(true);
    setAiError(null);
    setAiResult(null);
    try {
      const result = await aiService.suggestDrugs(trimmed, params.label);
      setAiResult(result);
    } catch (err) {
      setAiError((err as Error).message ?? 'AI request failed');
    } finally {
      setAiLoading(false);
    }
  }, [symptoms, params.label]);

  const searchDrug = useCallback(
    (drugName: string) => {
      router.push({
        pathname: '/search/results',
        params: {
          query: drugName,
          lat:   String(lat ?? -17.8292),
          lng:   String(lng ?? 31.0522),
        },
      });
    },
    [lat, lng, router],
  );

  const accentColor = params.color ?? Colors.primary;

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <FlatList
      data={drugs}
      keyExtractor={(d) => d.id}
      contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + Spacing.xxl }]}
      showsVerticalScrollIndicator={false}
      ListHeaderComponent={
        <View>
          {/* ── Category header ────────────────────────────────────────── */}
          <View style={[styles.header, { backgroundColor: accentColor }]}>
            <Text style={styles.headerLabel}>{params.label}</Text>
            <Text style={styles.headerSub}>
              {drugsLoading ? 'Loading…' : `${drugs.length} medicines in this category`}
            </Text>
          </View>

          {/* ── AI Advisor panel ───────────────────────────────────────── */}
          <View style={styles.aiCard}>
            <View style={styles.aiCardHeader}>
              <View style={[styles.aiIconWrap, { backgroundColor: accentColor + '1A' }]}>
                <Ionicons name="sparkles" size={18} color={accentColor} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.aiTitle}>AI Drug Advisor</Text>
                <Text style={styles.aiSub}>Describe your symptoms — GPT-4 will suggest medicines to search for</Text>
              </View>
            </View>

            <TextInput
              style={styles.aiInput}
              value={symptoms}
              onChangeText={setSymptoms}
              placeholder={`e.g. "I have a headache and high fever since yesterday…"`}
              placeholderTextColor={Colors.textMuted}
              multiline
              numberOfLines={3}
              textAlignVertical="top"
              returnKeyType="done"
            />

            <Pressable
              style={[
                styles.aiBtn,
                { backgroundColor: accentColor },
                (aiLoading || symptoms.trim().length < 3) && styles.aiBtnDisabled,
              ]}
              onPress={askAI}
              disabled={aiLoading || symptoms.trim().length < 3}
            >
              {aiLoading ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <>
                  <Ionicons name="sparkles-outline" size={15} color="#fff" />
                  <Text style={styles.aiBtnText}>Suggest medicines</Text>
                </>
              )}
            </Pressable>

            {/* AI error */}
            {aiError && (
              <View style={styles.aiErrorRow}>
                <Ionicons name="alert-circle-outline" size={14} color={Colors.error} />
                <Text style={styles.aiErrorText}>{aiError}</Text>
              </View>
            )}

            {/* AI result */}
            {aiResult && (
              <View style={styles.aiResult}>
                <Text style={styles.aiResultTitle}>Suggested medicines</Text>

                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.aiChipRow}
                >
                  {aiResult.drugs.map((drug) => (
                    <Pressable
                      key={drug}
                      style={[styles.aiChip, { borderColor: accentColor }]}
                      onPress={() => searchDrug(drug)}
                    >
                      <Ionicons name="search-outline" size={12} color={accentColor} />
                      <Text style={[styles.aiChipText, { color: accentColor }]}>{drug}</Text>
                    </Pressable>
                  ))}
                </ScrollView>

                <View style={styles.aiAdviceRow}>
                  <Ionicons name="information-circle-outline" size={14} color={Colors.textMuted} />
                  <Text style={styles.aiAdviceText}>{aiResult.advice}</Text>
                </View>
              </View>
            )}
          </View>

          {/* ── Section title ──────────────────────────────────────────── */}
          {!drugsLoading && drugs.length > 0 && (
            <Text style={styles.sectionTitle}>All medicines in this category</Text>
          )}
          {drugsLoading && (
            <View style={styles.loadingRow}>
              <ActivityIndicator size="small" color={Colors.primary} />
              <Text style={styles.loadingText}>Loading medicines…</Text>
            </View>
          )}
        </View>
      }
      renderItem={({ item }) => (
        <DrugCard drug={item} accentColor={accentColor} onPress={() => searchDrug(item.name)} />
      )}
      ItemSeparatorComponent={() => <View style={{ height: Spacing.xs }} />}
    />
  );
}

// ─── DrugCard ─────────────────────────────────────────────────────────────────

function DrugCard({
  drug,
  accentColor,
  onPress,
}: {
  drug:        DrugCatalogEntry;
  accentColor: string;
  onPress:     () => void;
}) {
  const brandNames = drug.aliases
    .filter((a) => a.type === 'BRAND')
    .map((a) => a.name)
    .slice(0, 3);

  const stockCount = drug._count.inventory;

  return (
    <Pressable
      style={({ pressed }) => [styles.drugCard, pressed && { opacity: 0.85 }]}
      onPress={onPress}
    >
      <View style={[styles.drugIconWrap, { backgroundColor: accentColor + '15' }]}>
        <Ionicons name="medical" size={18} color={accentColor} />
      </View>

      <View style={{ flex: 1 }}>
        <View style={styles.drugNameRow}>
          <Text style={styles.drugName}>{drug.name}</Text>
          {drug.requiresPrescription && (
            <View style={styles.rxBadge}>
              <Text style={styles.rxText}>Rx</Text>
            </View>
          )}
          {drug.isControlled && (
            <View style={styles.cdBadge}>
              <Text style={styles.cdText}>CD</Text>
            </View>
          )}
        </View>

        {brandNames.length > 0 && (
          <Text style={styles.brandNames} numberOfLines={1}>
            {brandNames.join(' · ')}
          </Text>
        )}

        <Text style={styles.stockHint}>
          {stockCount > 0 ? `Available at ${stockCount} location${stockCount !== 1 ? 's' : ''}` : 'Search to check availability'}
        </Text>
      </View>

      <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} />
    </Pressable>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  list: { backgroundColor: Colors.background },

  // Header
  header: {
    paddingHorizontal: Spacing.lg,
    paddingTop:        Spacing.xl,
    paddingBottom:     Spacing.xxl,
  },
  headerLabel: {
    fontSize:   FontSize.xxl,
    fontWeight: FontWeight.bold,
    color:      '#fff',
    letterSpacing: -0.3,
  },
  headerSub: {
    fontSize:  FontSize.sm,
    color:     'rgba(255,255,255,0.75)',
    marginTop: Spacing.xs,
  },

  // AI card
  aiCard: {
    margin:          Spacing.md,
    marginTop:       -Spacing.lg,
    backgroundColor: Colors.surface,
    borderRadius:    Radius.xl,
    padding:         Spacing.md,
    borderWidth:     1,
    borderColor:     Colors.border,
    gap:             Spacing.sm,
    ...Shadow.md,
  },
  aiCardHeader: {
    flexDirection: 'row',
    alignItems:    'flex-start',
    gap:           Spacing.sm,
  },
  aiIconWrap: {
    width:          36,
    height:         36,
    borderRadius:   Radius.md,
    alignItems:     'center',
    justifyContent: 'center',
    flexShrink:     0,
  },
  aiTitle: {
    fontSize:   FontSize.md,
    fontWeight: FontWeight.bold,
    color:      Colors.text,
  },
  aiSub: {
    fontSize:  FontSize.xs,
    color:     Colors.textMuted,
    marginTop: 2,
    lineHeight: LineHeight.xs,
  },
  aiInput: {
    backgroundColor:  Colors.background,
    borderRadius:     Radius.md,
    borderWidth:      1,
    borderColor:      Colors.border,
    padding:          Spacing.sm,
    fontSize:         FontSize.sm,
    color:            Colors.text,
    minHeight:        72,
    lineHeight:       LineHeight.sm,
  },
  aiBtn: {
    flexDirection:   'row',
    alignItems:      'center',
    justifyContent:  'center',
    gap:             Spacing.xs,
    borderRadius:    Radius.full,
    paddingVertical: Spacing.sm + 2,
  },
  aiBtnDisabled: { opacity: 0.45 },
  aiBtnText: {
    fontSize:   FontSize.sm,
    fontWeight: FontWeight.bold,
    color:      '#fff',
  },
  aiErrorRow: {
    flexDirection: 'row',
    alignItems:    'center',
    gap:           Spacing.xs,
  },
  aiErrorText: {
    fontSize:  FontSize.xs,
    color:     Colors.error,
    flex:      1,
  },

  // AI result
  aiResult: {
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
    paddingTop:     Spacing.sm,
    gap:            Spacing.sm,
  },
  aiResultTitle: {
    fontSize:   FontSize.xs,
    fontWeight: FontWeight.bold,
    color:      Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  aiChipRow: { gap: Spacing.xs, paddingVertical: 2 },
  aiChip: {
    flexDirection:     'row',
    alignItems:        'center',
    gap:               4,
    backgroundColor:   Colors.surface,
    borderWidth:       1.5,
    borderRadius:      Radius.full,
    paddingHorizontal: Spacing.md,
    paddingVertical:   Spacing.xs + 2,
    ...Shadow.xs,
  },
  aiChipText: {
    fontSize:   FontSize.sm,
    fontWeight: FontWeight.semibold,
  },
  aiAdviceRow: {
    flexDirection: 'row',
    alignItems:    'flex-start',
    gap:           Spacing.xs,
    backgroundColor: Colors.background,
    borderRadius:  Radius.sm,
    padding:       Spacing.sm,
  },
  aiAdviceText: {
    flex:       1,
    fontSize:   FontSize.xs,
    color:      Colors.textSecondary,
    lineHeight: LineHeight.xs,
  },

  // Section title
  sectionTitle: {
    fontSize:          FontSize.sm,
    fontWeight:        FontWeight.bold,
    color:             Colors.text,
    paddingHorizontal: Spacing.md,
    paddingTop:        Spacing.sm,
    paddingBottom:     Spacing.xs,
  },
  loadingRow: {
    flexDirection:   'row',
    alignItems:      'center',
    gap:             Spacing.sm,
    padding:         Spacing.md,
  },
  loadingText: {
    fontSize: FontSize.sm,
    color:    Colors.textMuted,
  },

  // Drug card
  drugCard: {
    flexDirection:     'row',
    alignItems:        'center',
    gap:               Spacing.sm,
    backgroundColor:   Colors.surface,
    marginHorizontal:  Spacing.md,
    borderRadius:      Radius.lg,
    padding:           Spacing.md,
    borderWidth:       1,
    borderColor:       Colors.border,
    ...Shadow.xs,
  },
  drugIconWrap: {
    width:          40,
    height:         40,
    borderRadius:   Radius.md,
    alignItems:     'center',
    justifyContent: 'center',
    flexShrink:     0,
  },
  drugNameRow: {
    flexDirection: 'row',
    alignItems:    'center',
    gap:           Spacing.xs,
    flexWrap:      'wrap',
  },
  drugName: {
    fontSize:   FontSize.md,
    fontWeight: FontWeight.semibold,
    color:      Colors.text,
  },
  rxBadge: {
    backgroundColor:   '#FEF3C7',
    borderWidth:       1,
    borderColor:       '#FDE68A',
    borderRadius:      3,
    paddingHorizontal: 5,
    paddingVertical:   1,
  },
  rxText: {
    fontSize:   FontSize.xxs,
    fontWeight: FontWeight.bold,
    color:      '#92400E',
  },
  cdBadge: {
    backgroundColor:   '#FEE2E2',
    borderWidth:       1,
    borderColor:       '#FECACA',
    borderRadius:      3,
    paddingHorizontal: 5,
    paddingVertical:   1,
  },
  cdText: {
    fontSize:   FontSize.xxs,
    fontWeight: FontWeight.bold,
    color:      '#991B1B',
  },
  brandNames: {
    fontSize:  FontSize.xs,
    color:     Colors.textMuted,
    marginTop: 2,
  },
  stockHint: {
    fontSize:  FontSize.xs,
    color:     Colors.textSecondary,
    marginTop: 3,
  },
});
