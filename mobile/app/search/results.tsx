import { useState, useMemo } from 'react';
import {
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useLocalSearchParams, useNavigation, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useSearch } from '@/hooks/useSearch';
import { SearchResultCard } from '@/components/SearchResultCard';
import { PharmacyMapView } from '@/components/PharmacyMapView';
import { EmptyState } from '@/components/ui/EmptyState';
import { SearchResultSkeleton } from '@/components/ui/SkeletonLoader';
import { DrugSearchResult, DrugSuggestion, SearchSortBy } from '@/types';
import { Colors, FontSize, FontWeight, LineHeight, Radius, Spacing } from '@/constants/theme';

// ─── Constants ────────────────────────────────────────────────────────────────

const SORT_OPTIONS: { label: string; value: SearchSortBy }[] = [
  { label: 'Best Match',  value: 'relevance' },
  { label: 'Nearest',     value: 'distance'  },
  { label: 'Cheapest',    value: 'price'     },
  { label: 'Name A–Z',    value: 'name'      },
];

const RADIUS_OPTIONS = [2, 5, 10, 25] as const;
type RadiusKm = typeof RADIUS_OPTIONS[number];

type ViewMode = 'list' | 'map';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function checkOpenNow(r: DrugSearchResult): boolean {
  if (r.isOpen24h) return true;
  const hhmm = (s: string) => {
    const [h, m] = s.split(':').map(Number);
    return h * 60 + m;
  };
  const now = new Date();
  const cur = now.getHours() * 60 + now.getMinutes();
  return cur >= hhmm(r.openingTime) && cur < hhmm(r.closingTime);
}

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function SearchResultsScreen() {
  const router     = useRouter();
  const insets     = useSafeAreaInsets();
  const navigation = useNavigation();

  const params = useLocalSearchParams<{
    query: string;
    lat:   string;
    lng:   string;
    city?: string;
  }>();

  const [sortBy,      setSortBy]      = useState<SearchSortBy>('relevance');
  const [inStockOnly, setInStockOnly] = useState(true);
  const [openNowOnly, setOpenNowOnly] = useState(false);
  const [radius,      setRadius]      = useState<RadiusKm>(10);
  const [viewMode,    setViewMode]    = useState<ViewMode>('list');

  useEffect(() => {
    navigation.setOptions({
      title: params.query ? `"${params.query}"` : 'Search Results',
    });
  }, [params.query]);

  const { data, isLoading, isFetching, error, refetch } = useSearch(
    params.query
      ? {
          query:       params.query,
          lat:         parseFloat(params.lat),
          lng:         parseFloat(params.lng),
          sortBy,
          inStockOnly,
          radius,
          city:        params.city,
        }
      : null,
  );

  const rawResults = data?.results ?? [];
  const results    = useMemo(
    () => (openNowOnly ? rawResults.filter(checkOpenNow) : rawResults),
    [rawResults, openNowOnly],
  );

  const suggestions   = data?.suggestions ?? [];
  const oosCount      = data?.outOfStockNearbyCount ?? 0;
  const parsed        = data?.parsedQuery;
  const activeFilters = [inStockOnly, openNowOnly, radius !== 10].filter(Boolean).length;
  const nextRadius    = RADIUS_OPTIONS.find((r) => r > radius) ?? null;

  const userLat = parseFloat(params.lat);
  const userLng = parseFloat(params.lng);

  // ── Loading skeleton ───────────────────────────────────────────────────────
  if (isLoading) {
    return (
      <View style={[styles.container, { paddingBottom: insets.bottom }]}>
        {/* Show bars in skeleton state too */}
        <View style={styles.sortBarRow}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.sortScroll}
            style={{ flex: 1 }}
          >
            {SORT_OPTIONS.map((opt) => (
              <View
                key={opt.value}
                style={[styles.sortChip, opt.value === sortBy && styles.sortChipActive]}
              >
                <Text
                  style={[
                    styles.sortChipText,
                    opt.value === sortBy && styles.sortChipTextActive,
                  ]}
                >
                  {opt.label}
                </Text>
              </View>
            ))}
          </ScrollView>
        </View>
        <ScrollView
          contentContainerStyle={styles.skeletonList}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.skeletonHeader}>
            <View style={styles.skeletonHeaderDot} />
            <Text style={styles.skeletonLabel}>Searching for "{params.query}"…</Text>
          </View>
          <SearchResultSkeleton />
          <SearchResultSkeleton />
          <SearchResultSkeleton />
        </ScrollView>
      </View>
    );
  }

  // ── Error ──────────────────────────────────────────────────────────────────
  if (error) {
    return (
      <EmptyState
        emoji="⚠️"
        title="Search failed"
        description={(error as Error).message}
        action={{ label: 'Retry', onPress: () => refetch() }}
      />
    );
  }

  return (
    <View style={[styles.container, { paddingBottom: insets.bottom }]}>

      {/* ── Sort bar + view toggle ─────────────────────────────────────────── */}
      <View style={styles.sortBarRow}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.sortScroll}
          style={{ flex: 1 }}
        >
          {SORT_OPTIONS.map((opt) => (
            <Pressable
              key={opt.value}
              style={[styles.sortChip, sortBy === opt.value && styles.sortChipActive]}
              onPress={() => setSortBy(opt.value)}
            >
              <Text
                style={[
                  styles.sortChipText,
                  sortBy === opt.value && styles.sortChipTextActive,
                ]}
              >
                {opt.label}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        <Pressable
          style={styles.viewToggle}
          onPress={() => setViewMode((v) => (v === 'list' ? 'map' : 'list'))}
        >
          <Ionicons
            name={viewMode === 'list' ? 'map-outline' : 'list-outline'}
            size={18}
            color={Colors.primary}
          />
          <Text style={styles.viewToggleText}>
            {viewMode === 'list' ? 'Map' : 'List'}
          </Text>
        </Pressable>
      </View>

      {/* ── Filter bar ────────────────────────────────────────────────────── */}
      {viewMode === 'list' && (
        <View style={styles.filterBar}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={[styles.sortScroll, { alignItems: 'center' }]}
          >
            <FilterChip
              label="In Stock"
              active={inStockOnly}
              icon={inStockOnly ? 'checkbox' : 'square-outline'}
              onPress={() => setInStockOnly((v) => !v)}
            />
            <FilterChip
              label="Open Now"
              active={openNowOnly}
              icon={openNowOnly ? 'checkbox' : 'square-outline'}
              onPress={() => setOpenNowOnly((v) => !v)}
            />

            <View style={styles.filterSep} />
            <Text style={styles.filterLabel}>Within</Text>

            {RADIUS_OPTIONS.map((km) => (
              <FilterChip
                key={km}
                label={`${km} km`}
                active={radius === km}
                onPress={() => setRadius(km)}
              />
            ))}
          </ScrollView>
        </View>
      )}

      {/* ── Parsed query banner ───────────────────────────────────────────── */}
      {parsed && viewMode === 'list' && (
        <View style={styles.parsedBar}>
          <Text style={styles.parsedText} numberOfLines={1}>
            Results for{' '}
            <Text style={styles.parsedHighlight}>"{parsed.namePart}"</Text>
            {parsed.strengthHint ? ` · ${parsed.strengthHint}` : ''}
            {parsed.formHint     ? ` · ${parsed.formHint.toLowerCase()}` : ''}
          </Text>
          {isFetching && (
            <View style={styles.updatingPill}>
              <Text style={styles.updatingText}>Updating…</Text>
            </View>
          )}
        </View>
      )}

      {/* ── Map view ─────────────────────────────────────────────────────── */}
      {viewMode === 'map' && (
        <PharmacyMapView
          results={results}
          userLat={userLat}
          userLng={userLng}
        />
      )}

      {/* ── List view ────────────────────────────────────────────────────── */}
      {viewMode === 'list' && (
        results.length > 0 ? (
          <FlatList
            data={results}
            keyExtractor={(item: DrugSearchResult) => item.inventoryItemId}
            renderItem={({ item }) => <SearchResultCard result={item} />}
            contentContainerStyle={styles.list}
            showsVerticalScrollIndicator={false}
            ListHeaderComponent={
              <View style={styles.listHeader}>
                <Text style={styles.resultCount}>
                  {results.length} result{results.length !== 1 ? 's' : ''}
                  {openNowOnly ? ' · open now' : ''}
                </Text>
                {activeFilters > 0 && (
                  <View style={styles.filterBadge}>
                    <Text style={styles.filterBadgeText}>
                      {activeFilters} filter{activeFilters !== 1 ? 's' : ''} active
                    </Text>
                  </View>
                )}
              </View>
            }
            ItemSeparatorComponent={() => <View style={{ height: Spacing.sm }} />}
          />
        ) : (
          // ── Empty state ───────────────────────────────────────────────────
          <ScrollView contentContainerStyle={styles.emptyWrapper}>
            <EmptyState
              emoji={openNowOnly ? '🕐' : oosCount > 0 ? '📦' : '😕'}
              title={
                openNowOnly
                  ? 'None open right now'
                  : oosCount > 0
                  ? 'Currently out of stock'
                  : 'Nothing found nearby'
              }
              description={
                openNowOnly
                  ? rawResults.length > 0
                    ? `${rawResults.length} pharmacies have this but are currently closed.`
                    : `No pharmacies found within ${radius} km.`
                  : oosCount > 0
                  ? `${oosCount} pharmacies near you carry this but it's out of stock.`
                  : `No pharmacies within ${radius} km have "${params.query}".`
              }
              action={
                openNowOnly
                  ? { label: 'Show All Hours', onPress: () => setOpenNowOnly(false) }
                  : inStockOnly && oosCount > 0
                  ? { label: 'Show Out-of-Stock Too', onPress: () => setInStockOnly(false) }
                  : undefined
              }
              secondaryAction={
                nextRadius
                  ? { label: `Try within ${nextRadius} km`, onPress: () => setRadius(nextRadius) }
                  : undefined
              }
            />

            {/* Drug name suggestions */}
            {suggestions.length > 0 && (
              <View style={styles.suggestionsCard}>
                <Text style={styles.suggestionsTitle}>Did you mean?</Text>
                {suggestions.map((s: DrugSuggestion) => (
                  <Pressable
                    key={s.drugId}
                    style={styles.suggestionRow}
                    onPress={() =>
                      router.replace({
                        pathname: '/search/results',
                        params: {
                          query: s.drugName,
                          lat:   params.lat,
                          lng:   params.lng,
                          city:  params.city,
                        },
                      })
                    }
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={styles.suggestionName}>{s.drugName}</Text>
                      <Text style={styles.suggestionCat}>{s.category}</Text>
                    </View>
                    <Ionicons name="arrow-forward" size={15} color={Colors.primary} />
                  </Pressable>
                ))}
              </View>
            )}
          </ScrollView>
        )
      )}
    </View>
  );
}

// ─── FilterChip ───────────────────────────────────────────────────────────────

function FilterChip({
  label, active, icon, onPress,
}: {
  label:   string;
  active:  boolean;
  icon?:   React.ComponentProps<typeof Ionicons>['name'];
  onPress: () => void;
}) {
  return (
    <Pressable
      style={[styles.filterChip, active && styles.filterChipActive]}
      onPress={onPress}
    >
      {icon && (
        <Ionicons
          name={icon}
          size={11}
          color={active ? Colors.primary : Colors.textMuted}
        />
      )}
      <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>
        {label}
      </Text>
    </Pressable>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },

  // Sort bar
  sortBarRow: {
    flexDirection:     'row',
    alignItems:        'center',
    backgroundColor:   Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  sortScroll: {
    paddingHorizontal: Spacing.md,
    paddingVertical:   Spacing.sm + 2,
    gap:               Spacing.xs,
  },
  sortChip: {
    paddingHorizontal: Spacing.md,
    paddingVertical:   Spacing.xs + 2,
    borderRadius:      Radius.full,
    borderWidth:       1.5,
    borderColor:       Colors.border,
    backgroundColor:   Colors.surface,
  },
  sortChipActive: {
    borderColor:     Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  sortChipText: {
    fontSize:   FontSize.xs,
    color:      Colors.textSecondary,
    fontWeight: FontWeight.medium,
  },
  sortChipTextActive: {
    color:      Colors.primaryDark,
    fontWeight: FontWeight.semibold,
  },

  viewToggle: {
    flexDirection:     'row',
    alignItems:        'center',
    gap:               3,
    paddingHorizontal: Spacing.md,
    paddingVertical:   Spacing.sm,
    borderLeftWidth:   1,
    borderLeftColor:   Colors.border,
    minWidth:          64,
    justifyContent:    'center',
  },
  viewToggleText: {
    fontSize:   FontSize.xs,
    color:      Colors.primary,
    fontWeight: FontWeight.semibold,
  },

  // Filter bar
  filterBar: {
    backgroundColor:   Colors.background,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  filterChip: {
    flexDirection:     'row',
    alignItems:        'center',
    gap:               4,
    paddingHorizontal: Spacing.sm + 2,
    paddingVertical:   Spacing.xxs + 3,
    borderRadius:      Radius.full,
    borderWidth:       1,
    borderColor:       Colors.border,
    backgroundColor:   Colors.surface,
  },
  filterChipActive: {
    borderColor:     Colors.primary,
    backgroundColor: Colors.primaryMuted,
  },
  filterChipText: {
    fontSize:   FontSize.xs,
    color:      Colors.textSecondary,
    fontWeight: FontWeight.medium,
  },
  filterChipTextActive: {
    color:      Colors.primary,
    fontWeight: FontWeight.semibold,
  },
  filterSep: {
    width:            1,
    height:           16,
    backgroundColor:  Colors.border,
    marginHorizontal: Spacing.xs,
  },
  filterLabel: {
    fontSize:   FontSize.xs,
    color:      Colors.textMuted,
    fontWeight: FontWeight.medium,
  },

  // Parsed query banner
  parsedBar: {
    flexDirection:     'row',
    justifyContent:    'space-between',
    alignItems:        'center',
    paddingHorizontal: Spacing.md,
    paddingVertical:   Spacing.xs + 2,
    backgroundColor:   Colors.primaryMuted,
    borderBottomWidth: 1,
    borderBottomColor: Colors.primaryLight,
  },
  parsedText:      { flex: 1, fontSize: FontSize.xs, color: Colors.textSecondary },
  parsedHighlight: { color: Colors.primaryDark, fontWeight: FontWeight.semibold },
  updatingPill: {
    backgroundColor:   Colors.primaryLight,
    paddingHorizontal: Spacing.sm,
    paddingVertical:   2,
    borderRadius:      Radius.full,
    marginLeft:        Spacing.sm,
    borderWidth:       1,
    borderColor:       '#99F6E4',
  },
  updatingText: {
    fontSize:   FontSize.xxs,
    color:      Colors.primaryDark,
    fontWeight: FontWeight.semibold,
  },

  // Skeleton loading
  skeletonList: { padding: Spacing.md, gap: Spacing.sm },
  skeletonHeader: {
    flexDirection:  'row',
    alignItems:     'center',
    gap:            Spacing.xs,
    marginBottom:   Spacing.xs,
  },
  skeletonHeaderDot: {
    width:           8,
    height:          8,
    borderRadius:    4,
    backgroundColor: Colors.primary,
    opacity:         0.5,
  },
  skeletonLabel: {
    fontSize: FontSize.sm,
    color:    Colors.textMuted,
  },

  // List
  list: { padding: Spacing.md },
  listHeader: {
    flexDirection:  'row',
    alignItems:     'center',
    justifyContent: 'space-between',
    marginBottom:   Spacing.sm,
  },
  resultCount: {
    fontSize:   FontSize.sm,
    color:      Colors.textSecondary,
    fontWeight: FontWeight.medium,
  },
  filterBadge: {
    backgroundColor:   Colors.primaryLight,
    paddingHorizontal: Spacing.sm,
    paddingVertical:   2,
    borderRadius:      Radius.full,
    borderWidth:       1,
    borderColor:       '#99F6E4',
  },
  filterBadgeText: {
    fontSize:   FontSize.xxs,
    color:      Colors.primaryDark,
    fontWeight: FontWeight.semibold,
  },

  // Empty
  emptyWrapper:    { flexGrow: 1 },
  suggestionsCard: {
    margin:          Spacing.md,
    backgroundColor: Colors.surface,
    borderRadius:    Radius.lg,
    padding:         Spacing.md,
    borderWidth:     1,
    borderColor:     Colors.border,
  },
  suggestionsTitle: {
    fontSize:     FontSize.sm,
    fontWeight:   FontWeight.bold,
    color:        Colors.text,
    marginBottom: Spacing.sm,
  },
  suggestionRow: {
    flexDirection:   'row',
    alignItems:      'center',
    paddingVertical: Spacing.sm,
    borderTopWidth:  1,
    borderTopColor:  Colors.borderLight,
  },
  suggestionName: {
    fontSize:   FontSize.md,
    fontWeight: FontWeight.medium,
    color:      Colors.text,
    lineHeight: LineHeight.md,
  },
  suggestionCat: { fontSize: FontSize.xs, color: Colors.textMuted, marginTop: 2 },
});
