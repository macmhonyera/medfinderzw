import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SearchHistoryEntry } from '@/types';
import { Colors, FontSize, FontWeight, Radius, Spacing } from '@/constants/theme';

interface Props {
  entry:    SearchHistoryEntry;
  onSearch: (query: string, lat: number, lng: number, city?: string) => void;
  onDelete: (id: string) => void;
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60_000);
  if (mins < 1)   return 'just now';
  if (mins < 60)  return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs  < 24)  return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export function HistoryItem({ entry, onSearch, onDelete }: Props) {
  return (
    <View style={styles.row}>
      {/* Clock icon */}
      <View style={styles.iconWrap}>
        <Ionicons name="time-outline" size={16} color={Colors.textSecondary} />
      </View>

      {/* Main tap target */}
      <Pressable
        style={styles.content}
        onPress={() => onSearch(entry.query, entry.lat, entry.lng, entry.city ?? undefined)}
        hitSlop={{ top: 8, bottom: 8 }}
      >
        <Text style={styles.query} numberOfLines={1}>{entry.query}</Text>
        <View style={styles.metaRow}>
          {entry.city && (
            <>
              <Ionicons name="location-outline" size={11} color={Colors.textMuted} />
              <Text style={styles.metaCity}>{entry.city}</Text>
              <Text style={styles.metaDot}>·</Text>
            </>
          )}
          <Text style={styles.meta}>
            {entry.resultCount} result{entry.resultCount !== 1 ? 's' : ''}
          </Text>
          <Text style={styles.metaDot}>·</Text>
          <Text style={styles.meta}>{timeAgo(entry.createdAt)}</Text>
        </View>
      </Pressable>

      {/* Re-search shortcut */}
      <Pressable
        style={styles.reSearchBtn}
        onPress={() => onSearch(entry.query, entry.lat, entry.lng, entry.city ?? undefined)}
        hitSlop={10}
      >
        <Ionicons name="arrow-forward-circle-outline" size={22} color={Colors.primary} />
      </Pressable>

      {/* Delete */}
      <Pressable
        onPress={() => onDelete(entry.id)}
        hitSlop={10}
        style={styles.deleteBtn}
      >
        <Ionicons name="close-outline" size={17} color={Colors.textMuted} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection:     'row',
    alignItems:        'center',
    paddingVertical:   Spacing.sm + 3,
    paddingHorizontal: Spacing.md,
    gap:               Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
    backgroundColor:   Colors.surface,
  },

  iconWrap: {
    width:           32,
    height:          32,
    borderRadius:    Radius.sm,
    backgroundColor: Colors.surfaceHover,
    borderWidth:     1,
    borderColor:     Colors.border,
    justifyContent:  'center',
    alignItems:      'center',
    flexShrink:      0,
  },

  content: { flex: 1 },

  query: {
    fontSize:   FontSize.md,
    fontWeight: FontWeight.medium,
    color:      Colors.text,
    marginBottom: 3,
  },

  metaRow: {
    flexDirection: 'row',
    alignItems:    'center',
    gap:           3,
    flexWrap:      'nowrap',
  },
  metaCity: {
    fontSize: FontSize.xs,
    color:    Colors.textMuted,
  },
  metaDot: {
    fontSize: FontSize.xs,
    color:    Colors.textMuted,
  },
  meta: {
    fontSize: FontSize.xs,
    color:    Colors.textMuted,
  },

  reSearchBtn: { padding: Spacing.xs },
  deleteBtn:   { padding: Spacing.xs },
});
