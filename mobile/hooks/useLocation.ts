import { useEffect, useState } from 'react';
import * as Location from 'expo-location';

interface LocationState {
  lat: number | null;
  lng: number | null;
  error: string | null;
  loading: boolean;
}

// Default to Harare CBD if location is unavailable
export const HARARE_CBD = { lat: -17.8292, lng: 31.0522 };

export function useLocation(): LocationState {
  const [state, setState] = useState<LocationState>({
    lat: null,
    lng: null,
    error: null,
    loading: true,
  });

  useEffect(() => {
    let mounted = true;

    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();

        if (status !== 'granted') {
          if (mounted) {
            setState({
              ...HARARE_CBD,
              error: 'Location permission denied — using Harare CBD as default',
              loading: false,
            });
          }
          return;
        }

        const location = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });

        if (mounted) {
          setState({
            lat: location.coords.latitude,
            lng: location.coords.longitude,
            error: null,
            loading: false,
          });
        }
      } catch {
        if (mounted) {
          setState({
            ...HARARE_CBD,
            error: 'Could not get location — using Harare CBD as default',
            loading: false,
          });
        }
      }
    })();

    return () => {
      mounted = false;
    };
  }, []);

  return state;
}
