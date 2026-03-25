import { useState, useCallback, useEffect } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/context/auth.context';
import { useLocation } from '@/hooks/useLocation';
import { SearchBar } from '@/components/SearchBar';
import { searchService } from '@/services/search.service';
import { AutocompleteResult, SearchHistoryEntry } from '@/types';
import { ZW_CITIES, CityCoords } from '@/utils/distance';
import {
  Colors, FontSize, FontWeight, LineHeight, Radius, Shadow, Spacing,
} from '@/constants/theme';

// ─── Static data ──────────────────────────────────────────────────────────────

const CATEGORIES: {
  icon:     React.ComponentProps<typeof Ionicons>['name'];
  color:    string;
  bg:       string;
  label:    string;
  category: string;   // used for GET /drugs?category= (ILIKE)
  query:    string;   // fallback direct search query
}[] = [
  { icon: 'medical-outline', color: '#0891B2', bg: '#E0F2FE', label: 'Antibiotics',  category: 'antibiotic',     query: 'amoxicillin'   },
  { icon: 'body-outline',    color: '#7C3AED', bg: '#EDE9FE', label: 'Pain Relief',  category: 'analgesic',      query: 'paracetamol'   },
  { icon: 'bug-outline',     color: '#059669', bg: '#D1FAE5', label: 'Malaria',      category: 'antimalarial',   query: 'coartem'       },
  { icon: 'fitness-outline', color: '#DC2626', bg: '#FEE2E2', label: 'Cough & Cold', category: 'respiratory',    query: 'salbutamol'    },
  { icon: 'sunny-outline',   color: '#D97706', bg: '#FEF3C7', label: 'Vitamins',     category: 'vitamin',        query: 'vitamin c'     },
  { icon: 'heart-outline',   color: '#DB2777', bg: '#FCE7F3', label: 'Heart',        category: 'antihypertensive', query: 'amlodipine'  },
];

const QUICK_SEARCHES = [
  'Panado',
  'Amoxicillin 500mg',
  'Metformin',
  'Ciprofloxacin',
  'Vitamin C',
  'Losartan',
  'Salbutamol inhaler',
  'Omeprazole',
];

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { lat, lng, loading: locLoading, error: locError } = useLocation();

  const [query,       setQuery]       = useState('');
  const [manualCity,  setManualCity]  = useState<CityCoords | null>(null);
  const [suggestions, setSuggestions] = useState<AutocompleteResult[]>([]);

  useEffect(() => {
    if (!locError) setManualCity(null);
  }, [locError]);

  // Autocomplete: debounce 300 ms after each keystroke
  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const results = await searchService.autocomplete(trimmed);
        setSuggestions(results);
      } catch {
        setSuggestions([]);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  const effectiveLat = manualCity?.lat ?? lat  ?? -17.8292;
  const effectiveLng = manualCity?.lng ?? lng  ?? 31.0522;

  const { data: historyData } = useQuery({
    queryKey: ['history'],
    queryFn:  () => searchService.getHistory(6),
    enabled:  !!user,
    staleTime: 60_000,
  });

  const navigate = useCallback(
    (q: string) => {
      const trimmed = q.trim();
      if (!trimmed) return;
      setQuery('');
      setSuggestions([]);
      router.push({
        pathname: '/search/results',
        params: {
          query: trimmed,
          lat:   String(effectiveLat),
          lng:   String(effectiveLng),
          ...(manualCity ? { city: manualCity.name } : {}),
        },
      });
    },
    [effectiveLat, effectiveLng, manualCity, router],
  );

  const showSuggestions = query.trim().length >= 2 && suggestions.length > 0;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ paddingBottom: insets.bottom + Spacing.xxl }}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      {/* ── GPS banner + city picker ─────────────────────────────────────── */}
      {locError && !locLoading && (
        <View style={styles.locBannerWrap}>
          <View style={styles.locBanner}>
            <Ionicons name="location-outline" size={14} color={Colors.warningDark} />
            <Text style={styles.locBannerText}>
              GPS unavailable
              {manualCity
                ? ` · Searching near ${manualCity.name}`
                : ' · Select your city below'}
            </Text>
            {manualCity && (
              <Pressable onPress={() => setManualCity(null)} hitSlop={8}>
                <Ionicons name="close-circle" size={15} color={Colors.warningDark} />
              </Pressable>
            )}
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.cityScroll}
          >
            {ZW_CITIES.map((city) => (
              <Pressable
                key={city.name}
                style={[
                  styles.cityChip,
                  manualCity?.name === city.name && styles.cityChipActive,
                ]}
                onPress={() => setManualCity(city)}
              >
                <Text
                  style={[
                    styles.cityChipText,
                    manualCity?.name === city.name && styles.cityChipTextActive,
                  ]}
                >
                  {city.name}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      )}

      {/* ── Hero ─────────────────────────────────────────────────────────── */}
      <View style={[styles.hero, { paddingTop: insets.top + Spacing.lg }]}>
        {/* Decorative circles (absolute, clipped by heroBg) */}
        <View style={styles.heroBg} pointerEvents="none">
          <View style={styles.heroDeco1} />
          <View style={styles.heroDeco2} />
        </View>

        <Text style={styles.heroEyebrow}>MEDICINE FINDER</Text>
        <Text style={styles.heroTitle}>Find medicine{'\n'}near you now</Text>
        <Text style={styles.heroSub}>
          Search across pharmacies in Zimbabwe — compare prices, check stock, reserve in seconds.
        </Text>

        {/* Search bar + autocomplete suggestions */}
        <View style={styles.heroSearchWrap}>
          <SearchBar
            value={query}
            onChangeText={setQuery}
            onSearch={navigate}
            onClear={() => setSuggestions([])}
            placeholder="Drug name, brand, or condition…"
          />
        </View>
      </View>

      {/* ── Autocomplete suggestions (shown while typing) ─────────────────── */}
      {showSuggestions ? (
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Suggestions</Text>
          <View style={styles.suggestCard}>
            {suggestions.map((s, i) => (
              <Pressable
                key={`${s.drugId}-${s.name}`}
                style={[
                  styles.suggestRow,
                  i > 0 && styles.suggestRowBorder,
                ]}
                onPress={() => navigate(s.aliasOf ?? s.name)}
              >
                <View style={styles.suggestIconWrap}>
                  <Ionicons name="medical-outline" size={15} color={Colors.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.suggestName}>{s.name}</Text>
                  {s.aliasOf ? (
                    <Text style={styles.suggestMeta}>Brand name · {s.aliasOf}</Text>
                  ) : (
                    <Text style={styles.suggestMeta}>{s.category}</Text>
                  )}
                </View>
                <Ionicons name="arrow-forward-outline" size={14} color={Colors.textMuted} />
              </Pressable>
            ))}
          </View>
        </View>
      ) : (
        <>
          {/* ── Browse by category ────────────────────────────────────────── */}
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Browse by Category</Text>
            <View style={styles.grid}>
              {CATEGORIES.map((cat) => (
                <Pressable
                  key={cat.label}
                  style={({ pressed }) => [styles.catCard, pressed && styles.catCardPressed]}
                  onPress={() =>
                    router.push({
                      pathname: '/search/category',
                      params: {
                        label:    cat.label,
                        category: cat.category,
                        color:    cat.color,
                      },
                    })
                  }
                >
                  <View style={[styles.catIconWrap, { backgroundColor: cat.bg }]}>
                    <Ionicons name={cat.icon} size={22} color={cat.color} />
                  </View>
                  <Text style={styles.catLabel}>{cat.label}</Text>
                </Pressable>
              ))}
            </View>
          </View>

          {/* ── Popular searches ──────────────────────────────────────────── */}
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Popular Searches</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipScroll}
            >
              {QUICK_SEARCHES.map((q) => (
                <Pressable
                  key={q}
                  style={({ pressed }) => [styles.quickChip, pressed && { opacity: 0.75 }]}
                  onPress={() => navigate(q)}
                >
                  <Ionicons name="search-outline" size={12} color={Colors.primary} />
                  <Text style={styles.quickChipText}>{q}</Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>

          {/* ── Recent searches (authenticated only) ─────────────────────── */}
          {user && historyData && historyData.length > 0 && (
            <View style={styles.section}>
              <View style={styles.sectionHeaderRow}>
                <Text style={styles.sectionLabel}>Recent Searches</Text>
                <Pressable onPress={() => router.push('/(tabs)/history')}>
                  <Text style={styles.seeAll}>See all</Text>
                </Pressable>
              </View>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.chipScroll}
              >
                {historyData.map((entry: SearchHistoryEntry) => (
                  <Pressable
                    key={entry.id}
                    style={({ pressed }) => [styles.recentChip, pressed && { opacity: 0.75 }]}
                    onPress={() => navigate(entry.query)}
                  >
                    <Ionicons name="time-outline" size={12} color={Colors.textMuted} />
                    <Text style={styles.recentChipText} numberOfLines={1}>
                      {entry.query}
                    </Text>
                    {entry.resultCount > 0 && (
                      <View style={styles.resultCountPill}>
                        <Text style={styles.resultCountText}>{entry.resultCount}</Text>
                      </View>
                    )}
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          )}

          {/* ── Sign-in CTA ───────────────────────────────────────────────── */}
          {!user && (
            <Pressable
              style={({ pressed }) => [styles.signInCta, pressed && { opacity: 0.9 }]}
              onPress={() => router.push('/(auth)/login')}
            >
              <View style={styles.signInIconWrap}>
                <Ionicons name="person-add-outline" size={20} color={Colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.signInTitle}>Save searches & reserve medicine</Text>
                <Text style={styles.signInSub}>Create a free account in under a minute.</Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={Colors.primary} />
            </Pressable>
          )}
        </>
      )}
    </ScrollView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },

  // ── GPS banner ──────────────────────────────────────────────────────────────
  locBannerWrap: {
    backgroundColor: Colors.warningLight,
    borderBottomWidth: 1,
    borderBottomColor: '#FDE68A',
  },
  locBanner: {
    flexDirection:     'row',
    alignItems:        'center',
    gap:               Spacing.xs,
    paddingHorizontal: Spacing.md,
    paddingTop:        Spacing.xs + 2,
    paddingBottom:     Spacing.xs,
  },
  locBannerText: { flex: 1, fontSize: FontSize.xs, color: Colors.warningDark, lineHeight: LineHeight.xs },

  cityScroll: {
    paddingHorizontal: Spacing.md,
    paddingBottom:     Spacing.sm,
    paddingTop:        2,
    gap:               Spacing.xs,
  },
  cityChip: {
    paddingHorizontal: Spacing.md,
    paddingVertical:   Spacing.xxs + 3,
    borderRadius:      Radius.full,
    borderWidth:       1.5,
    borderColor:       '#FDE68A',
    backgroundColor:   '#FFFBEB',
  },
  cityChipActive: {
    borderColor:     Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  cityChipText: {
    fontSize:   FontSize.xs,
    color:      Colors.warningDark,
    fontWeight: FontWeight.medium,
  },
  cityChipTextActive: {
    color:      Colors.primaryDark,
    fontWeight: FontWeight.semibold,
  },

  // ── Hero ────────────────────────────────────────────────────────────────────
  hero: {
    backgroundColor:   Colors.primary,
    paddingHorizontal: Spacing.lg,
    paddingBottom:     Spacing.xxl,
    position:          'relative',
    // overflow:hidden removed — needed so the suggestions card below
    // can visually connect. The decorative circles are clipped by heroBg.
  },
  heroBg: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
  },
  heroDeco1: {
    position:        'absolute',
    top:             -56,
    right:           -48,
    width:           200,
    height:          200,
    borderRadius:    100,
    backgroundColor: 'rgba(255,255,255,0.07)',
  },
  heroDeco2: {
    position:        'absolute',
    bottom:          -32,
    left:            -24,
    width:           120,
    height:          120,
    borderRadius:    60,
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  heroEyebrow: {
    fontSize:      FontSize.xxs,
    fontWeight:    FontWeight.bold,
    color:         'rgba(255,255,255,0.55)',
    letterSpacing: 1.4,
    marginBottom:  Spacing.xs,
  },
  heroTitle: {
    fontSize:     FontSize.xxl + 4,
    fontWeight:   FontWeight.bold,
    color:        '#fff',
    lineHeight:   (FontSize.xxl + 4) * 1.2,
    marginBottom: Spacing.sm,
    letterSpacing: -0.3,
  },
  heroSub: {
    fontSize:     FontSize.sm,
    color:        'rgba(255,255,255,0.75)',
    lineHeight:   LineHeight.sm,
    marginBottom: Spacing.lg,
    maxWidth:     300,
  },
  heroSearchWrap: {
    borderRadius: Radius.full,
    ...Shadow.md,
  },

  // ── Autocomplete suggestions ─────────────────────────────────────────────
  suggestCard: {
    backgroundColor: Colors.surface,
    borderRadius:    Radius.lg,
    borderWidth:     1,
    borderColor:     Colors.border,
    overflow:        'hidden',
    ...Shadow.sm,
  },
  suggestRow: {
    flexDirection:     'row',
    alignItems:        'center',
    gap:               Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical:   Spacing.sm + 2,
  },
  suggestRowBorder: {
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
  },
  suggestIconWrap: {
    width:           32,
    height:          32,
    borderRadius:    Radius.sm,
    backgroundColor: Colors.primaryMuted,
    alignItems:      'center',
    justifyContent:  'center',
  },
  suggestName: {
    fontSize:   FontSize.md,
    fontWeight: FontWeight.semibold,
    color:      Colors.text,
  },
  suggestMeta: {
    fontSize:  FontSize.xs,
    color:     Colors.textMuted,
    marginTop: 1,
  },

  // ── Sections ────────────────────────────────────────────────────────────────
  section: {
    paddingTop:        Spacing.lg + 4,
    paddingHorizontal: Spacing.md,
    gap:               Spacing.sm,
  },
  sectionHeaderRow: {
    flexDirection:  'row',
    justifyContent: 'space-between',
    alignItems:     'center',
  },
  sectionLabel: {
    fontSize:   FontSize.sm,
    fontWeight: FontWeight.bold,
    color:      Colors.text,
  },
  seeAll: {
    fontSize:   FontSize.sm,
    color:      Colors.primary,
    fontWeight: FontWeight.semibold,
  },

  // ── Category grid ───────────────────────────────────────────────────────────
  grid: {
    flexDirection: 'row',
    flexWrap:      'wrap',
    gap:           Spacing.sm,
  },
  catCard: {
    width:           '30.5%',
    backgroundColor: Colors.surface,
    borderRadius:    Radius.lg,
    borderWidth:     1,
    borderColor:     Colors.border,
    paddingVertical: Spacing.md + 2,
    paddingHorizontal: Spacing.sm,
    alignItems:      'center',
    gap:             Spacing.sm,
    ...Shadow.xs,
  },
  catCardPressed: { opacity: 0.8, transform: [{ scale: 0.97 }] },
  catIconWrap: {
    width:          44,
    height:         44,
    borderRadius:   Radius.md,
    justifyContent: 'center',
    alignItems:     'center',
  },
  catLabel: {
    fontSize:  FontSize.xs,
    fontWeight: FontWeight.semibold,
    color:     Colors.text,
    textAlign: 'center',
  },

  // ── Quick search chips ───────────────────────────────────────────────────────
  chipScroll: { gap: Spacing.xs, paddingVertical: Spacing.xs },
  quickChip: {
    flexDirection:     'row',
    alignItems:        'center',
    gap:               4,
    backgroundColor:   Colors.surface,
    borderRadius:      Radius.full,
    borderWidth:       1.5,
    borderColor:       Colors.primaryLight,
    paddingHorizontal: Spacing.md,
    paddingVertical:   Spacing.xs + 3,
  },
  quickChipText: {
    fontSize:   FontSize.sm,
    color:      Colors.primary,
    fontWeight: FontWeight.medium,
  },

  // ── Recent chips ────────────────────────────────────────────────────────────
  recentChip: {
    flexDirection:     'row',
    alignItems:        'center',
    gap:               5,
    backgroundColor:   Colors.surface,
    borderRadius:      Radius.full,
    borderWidth:       1,
    borderColor:       Colors.border,
    paddingHorizontal: Spacing.md,
    paddingVertical:   Spacing.xs + 3,
    ...Shadow.xs,
  },
  recentChipText: {
    fontSize: FontSize.sm,
    color:    Colors.text,
    maxWidth: 140,
  },
  resultCountPill: {
    backgroundColor:   Colors.primaryLight,
    borderRadius:      Radius.full,
    paddingHorizontal: 6,
    paddingVertical:   1,
    borderWidth:       1,
    borderColor:       '#99F6E4',
  },
  resultCountText: {
    fontSize:   FontSize.xxs,
    color:      Colors.primaryDark,
    fontWeight: FontWeight.bold,
  },

  // ── Sign-in CTA ─────────────────────────────────────────────────────────────
  signInCta: {
    flexDirection:   'row',
    alignItems:      'center',
    gap:             Spacing.md,
    margin:          Spacing.md,
    marginTop:       Spacing.lg,
    backgroundColor: Colors.surface,
    borderRadius:    Radius.lg,
    padding:         Spacing.md,
    borderWidth:     1,
    borderColor:     Colors.primaryLight,
    borderLeftWidth: 3,
    borderLeftColor: Colors.primary,
    ...Shadow.sm,
  },
  signInIconWrap: {
    width:           40,
    height:          40,
    borderRadius:    20,
    backgroundColor: Colors.primaryMuted,
    alignItems:      'center',
    justifyContent:  'center',
    flexShrink:      0,
  },
  signInTitle: {
    fontSize:   FontSize.sm,
    fontWeight: FontWeight.semibold,
    color:      Colors.text,
    lineHeight: LineHeight.sm,
  },
  signInSub: {
    fontSize:  FontSize.xs,
    color:     Colors.textSecondary,
    marginTop: 2,
  },
});
