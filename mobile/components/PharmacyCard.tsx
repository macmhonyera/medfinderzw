import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { PharmacyBranch } from '@/types';

interface Props {
  pharmacy: PharmacyBranch;
  distanceKm?: number;
}

export function PharmacyCard({ pharmacy, distanceKm }: Props) {
  const router = useRouter();

  return (
    <Pressable
      style={styles.card}
      onPress={() => router.push(`/pharmacy/${pharmacy.id}`)}
    >
      <View style={styles.header}>
        <Text style={styles.name}>{pharmacy.name}</Text>
        {pharmacy.isVerified && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>✓</Text>
          </View>
        )}
      </View>

      <Text style={styles.address}>{pharmacy.address}, {pharmacy.city}</Text>

      <View style={styles.meta}>
        <Text style={styles.hours}>
          {pharmacy.isOpen24h
            ? '🟢 24h'
            : `${pharmacy.openingTime} – ${pharmacy.closingTime}`}
        </Text>
        {distanceKm !== undefined && (
          <Text style={styles.distance}>
            {distanceKm < 1
              ? `${Math.round(distanceKm * 1000)} m`
              : `${distanceKm} km`}
          </Text>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  name: { fontSize: 15, fontWeight: '700', color: '#111827', flex: 1 },
  badge: {
    backgroundColor: '#d1fae5',
    width: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  badgeText: { color: '#065f46', fontSize: 11, fontWeight: '700' },
  address: { fontSize: 13, color: '#6b7280', marginBottom: 8 },
  meta: { flexDirection: 'row', justifyContent: 'space-between' },
  hours: { fontSize: 12, color: '#374151' },
  distance: { fontSize: 12, color: '#0f766e', fontWeight: '600' },
});
