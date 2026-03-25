import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/context/auth.context';
import { useLocation } from '@/hooks/useLocation';
import { HistoryItem } from '@/components/HistoryItem';
import { EmptyState } from '@/components/ui/EmptyState';
import { Spinner } from '@/components/ui/Spinner';
import { searchService } from '@/services/search.service';
import { SearchHistoryEntry } from '@/types';
import { Colors, FontSize, FontWeight, Spacing } from '@/constants/theme';

export default function HistoryScreen() {
  const router    = useRouter();
  const insets    = useSafeAreaInsets();
  const { user }  = useAuth();
  const { lat, lng } = useLocation();
  const qc        = useQueryClient();

  const {
    data: history,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['history'],
    queryFn:  () => searchService.getHistory(50),
    enabled:  !!user,
    staleTime: 30_000,
  });

  const { mutate: deleteEntry } = useMutation({
    mutationFn: (id: string) => searchService.deleteHistoryEntry(id),
    onSuccess:  () => qc.invalidateQueries({ queryKey: ['history'] }),
    onError:    (e: Error) => Alert.alert('Error', e.message),
  });

  const { mutate: clearAll, isPending: isClearing } = useMutation({
    mutationFn: searchService.clearHistory,
    onSuccess:  () => qc.invalidateQueries({ queryKey: ['history'] }),
    onError:    (e: Error) => Alert.alert('Error', e.message),
  });

  const handleReSearch = (query: string, entryLat: number, entryLng: number, city?: string) => {
    router.push({
      pathname: '/search/results',
      params: {
        query,
        lat:  String(lat ?? entryLat),
        lng:  String(lng ?? entryLng),
        city: city ?? undefined,
      },
    });
  };

  const handleClearAll = () => {
    Alert.alert(
      'Clear all history?',
      'This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Clear All', style: 'destructive', onPress: () => clearAll() },
      ],
    );
  };

  // ── Unauthenticated ───────────────────────────────────────────────────────
  if (!user) {
    return (
      <EmptyState
        emoji="🔒"
        title="Sign in to see history"
        description="Your recent searches are saved when you have an account."
        action={{ label: 'Sign In', onPress: () => router.push('/(auth)/login') }}
      />
    );
  }

  // ── Loading ───────────────────────────────────────────────────────────────
  if (isLoading) {
    return <Spinner full label="Loading history…" />;
  }

  // ── Error ─────────────────────────────────────────────────────────────────
  if (error) {
    return (
      <EmptyState
        emoji="⚠️"
        title="Couldn't load history"
        description={(error as Error).message}
        action={{ label: 'Retry', onPress: () => refetch() }}
      />
    );
  }

  // ── Empty ─────────────────────────────────────────────────────────────────
  if (!history || history.length === 0) {
    return (
      <EmptyState
        emoji="🔍"
        title="No searches yet"
        description="Your search history will appear here once you start looking for medicines."
        action={{ label: 'Search Now', onPress: () => router.push('/(tabs)') }}
      />
    );
  }

  return (
    <View style={[styles.container, { paddingBottom: insets.bottom }]}>
      {/* Header row */}
      <View style={styles.headerRow}>
        <Text style={styles.countText}>
          {history.length} search{history.length !== 1 ? 'es' : ''}
        </Text>
        <Pressable onPress={handleClearAll} disabled={isClearing}>
          <Text style={styles.clearBtn}>Clear all</Text>
        </Pressable>
      </View>

      <FlatList
        data={history}
        keyExtractor={(item: SearchHistoryEntry) => item.id}
        renderItem={({ item }) => (
          <HistoryItem
            entry={item}
            onSearch={handleReSearch}
            onDelete={deleteEntry}
          />
        )}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  headerRow: {
    flexDirection:  'row',
    justifyContent: 'space-between',
    alignItems:     'center',
    paddingHorizontal: Spacing.md,
    paddingVertical:   Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  countText: { fontSize: FontSize.sm, color: Colors.textSecondary },
  clearBtn: {
    fontSize:   FontSize.sm,
    color:      Colors.error,
    fontWeight: FontWeight.semibold,
  },
});
