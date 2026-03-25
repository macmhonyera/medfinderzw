import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import { useQuery } from '@tanstack/react-query';
import { useLocation, HARARE_CBD } from '@/hooks/useLocation';
import { api } from '@/lib/api';
import { Pharmacy, PharmacyBranch } from '@/types';
import { useRouter } from 'expo-router';
import { fitRegion } from '@/utils/distance';

// GET /pharmacies returns a paginated envelope: { items: Pharmacy[], total, page, limit }
interface PharmaciesPage {
  items: Pharmacy[];
}

export default function MapScreen() {
  const { lat, lng, loading } = useLocation();
  const router = useRouter();

  const { data } = useQuery<PharmaciesPage>({
    queryKey: ['pharmacies-map'],
    queryFn: async () => {
      const res = await api.get<PharmaciesPage>('/pharmacies', {
        params: { limit: 100 },
      });
      return res.data;
    },
    staleTime: 5 * 60 * 1000,
  });

  // Flatten all active branches into a single list for the map markers
  const branches = useMemo<(PharmacyBranch & { pharmacyName: string })[]>(() => {
    const pharmacies = data?.items ?? [];
    return pharmacies.flatMap((p) =>
      p.branches.map((b) => ({ ...b, pharmacyName: p.name })),
    );
  }, [data]);

  const userLat = lat ?? HARARE_CBD.lat;
  const userLng = lng ?? HARARE_CBD.lng;

  const initialRegion = useMemo(
    () =>
      fitRegion(
        branches.map((b) => ({ lat: b.latitude, lng: b.longitude })),
        userLat,
        userLng,
      ),
    // Only recalculate when branch count or user position changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [branches.length, userLat, userLng],
  );

  if (loading) {
    return (
      <View style={styles.center}>
        <Text style={styles.hint}>Loading map…</Text>
      </View>
    );
  }

  return (
    <MapView
      style={styles.map}
      initialRegion={initialRegion}
      showsUserLocation
      showsMyLocationButton
    >
      {branches.map((b) => (
        <Marker
          key={b.id}
          coordinate={{ latitude: b.latitude, longitude: b.longitude }}
          title={b.pharmacyName}
          description={`${b.name} · ${b.address}`}
          pinColor="#0f766e"
          onCalloutPress={() =>
            router.push({
              pathname: '/pharmacy/[id]',
              params: { id: b.id },
            })
          }
        />
      ))}
    </MapView>
  );
}

const styles = StyleSheet.create({
  map:    { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  hint:   { color: '#6b7280', fontSize: 14 },
});
