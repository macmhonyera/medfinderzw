/**
 * PharmacyMapView
 *
 * Full-screen MapView showing pharmacy markers from a search result set.
 * Tapping a marker slides up a compact preview card with CTAs.
 *
 * Requirements:
 *   npx expo install react-native-maps
 *   Android: set GOOGLE_MAPS_API_KEY in app.json → android.config.googleMaps.apiKey
 *   iOS: no API key needed (uses Apple Maps)
 */
import React, {
  memo,
  useCallback,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Animated,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import MapView, { Marker, Region } from 'react-native-maps';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { DrugSearchResult } from '@/types';
import { Badge } from '@/components/ui/Badge';
import { fitRegion, formatDistance, formatDistanceShort } from '@/utils/distance';
import {
  Colors,
  FontSize,
  FontWeight,
  Radius,
  Shadow,
  Spacing,
} from '@/constants/theme';

// ─── Constants ────────────────────────────────────────────────────────────────

const PREVIEW_HEIGHT = 220; // px — must match styles.previewCard height

// ─── Pharmacy pin marker ──────────────────────────────────────────────────────

interface PinProps {
  inStock:  boolean;
  selected: boolean;
}

const PharmacyPin = memo(function PharmacyPin({ inStock, selected }: PinProps) {
  return (
    <View
      style={[
        styles.pin,
        inStock ? styles.pinActive : styles.pinOut,
        selected && styles.pinSelected,
      ]}
    >
      <Ionicons
        name="medical"
        size={selected ? 14 : 11}
        color="#fff"
      />
      {selected && <View style={styles.pinRing} />}
    </View>
  );
});

// ─── Preview card ─────────────────────────────────────────────────────────────

function getOpenStatus(r: DrugSearchResult) {
  if (r.isOpen24h) return { label: 'Open 24 hours', open: true };
  const hhmm = (s: string) => {
    const [h, m] = s.split(':').map(Number);
    return h * 60 + m;
  };
  const now = new Date();
  const cur = now.getHours() * 60 + now.getMinutes();
  const open = cur >= hhmm(r.openingTime) && cur < hhmm(r.closingTime);
  return {
    label: open
      ? `Open · closes ${r.closingTime}`
      : `Closed · opens ${r.openingTime}`,
    open,
  };
}

interface PreviewProps {
  result:  DrugSearchResult;
  onClose: () => void;
}

function PreviewCard({ result, onClose }: PreviewProps) {
  const router = useRouter();
  const { label: hoursLabel, open: isOpen } = getOpenStatus(result);

  const openDetail = () => {
    onClose();
    router.push({
      pathname: '/pharmacy/[id]',
      params:   { id: result.branchId, data: JSON.stringify(result) },
    });
  };

  const openReservation = () => {
    onClose();
    router.push({
      pathname: '/reservation/new',
      params: {
        inventoryItemId: result.inventoryItemId,
        drugName:        result.drugName,
        strength:        result.strength,
        form:            result.form,
        pricePerPack:    result.pricePerPack,
        packSize:        String(result.packSize),
        unit:            result.unit,
        branchId:        result.branchId,
        branchName:      result.branchName,
        pharmacyName:    result.pharmacyName,
      },
    });
  };

  return (
    <View style={styles.previewCard}>
      {/* ── Drag handle ──────────────────────────────────────────────────── */}
      <View style={styles.handleRow}>
        <View style={styles.handleBar} />
        <Pressable onPress={onClose} hitSlop={14} style={styles.closeBtn}>
          <Ionicons name="close" size={18} color={Colors.textMuted} />
        </Pressable>
      </View>

      {/* ── Drug + price ─────────────────────────────────────────────────── */}
      <View style={styles.previewTopRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.previewDrug} numberOfLines={1}>
            {result.drugName}
          </Text>
          <Text style={styles.previewFormStrength}>
            {result.form.charAt(0) + result.form.slice(1).toLowerCase().replace(/_/g, ' ')}
            {' · '}{result.strength}
          </Text>
        </View>

        <View style={styles.previewPriceCol}>
          <Text style={styles.previewPrice}>${result.pricePerPack}</Text>
          <Badge
            label={result.inStock ? 'In Stock' : 'Out of Stock'}
            color={result.inStock ? 'success' : 'neutral'}
            dot
            size="sm"
          />
        </View>
      </View>

      {/* ── Pharmacy + hours + distance ──────────────────────────────────── */}
      <View style={styles.previewPharmacyRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.previewPharmacyName} numberOfLines={1}>
            {result.pharmacyName}
            {result.isVerified ? '  ✓' : ''}
          </Text>
          <View style={styles.previewMetaRow}>
            <View
              style={[
                styles.statusDot,
                { backgroundColor: isOpen ? Colors.success : Colors.error },
              ]}
            />
            <Text
              style={[
                styles.previewHours,
                { color: isOpen ? Colors.success : Colors.error },
              ]}
            >
              {hoursLabel}
            </Text>
            <Text style={styles.previewDist}>
              · {formatDistance(result.distanceKm)}
            </Text>
          </View>
        </View>
      </View>

      {/* ── CTA buttons ──────────────────────────────────────────────────── */}
      <View style={styles.previewActions}>
        <Pressable style={styles.detailBtn} onPress={openDetail}>
          <Ionicons name="information-circle-outline" size={16} color={Colors.primary} />
          <Text style={styles.detailBtnText}>View Details</Text>
        </Pressable>

        <Pressable
          style={[
            styles.reserveBtn,
            !result.inStock && styles.reserveBtnDisabled,
          ]}
          onPress={openReservation}
          disabled={!result.inStock}
        >
          <Ionicons name="calendar-outline" size={15} color="#fff" />
          <Text style={styles.reserveBtnText}>
            {result.inStock ? 'Reserve' : 'Unavailable'}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

interface Props {
  results: DrugSearchResult[];
  userLat: number;
  userLng: number;
}

export function PharmacyMapView({ results, userLat, userLng }: Props) {
  const mapRef    = useRef<MapView>(null);
  const slideAnim = useRef(new Animated.Value(PREVIEW_HEIGHT)).current;
  const [selected, setSelected] = useState<DrugSearchResult | null>(null);

  const initialRegion = useMemo<Region>(
    () =>
      fitRegion(
        results.map((r) => ({ lat: r.latitude, lng: r.longitude })),
        userLat,
        userLng,
      ),
    // Only recalculate when the result set identity changes (not on every render)
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [results.length, userLat, userLng],
  );

  const selectMarker = useCallback((r: DrugSearchResult) => {
    setSelected(r);
    Animated.spring(slideAnim, {
      toValue:         0,
      bounciness:      3,
      useNativeDriver: true,
    }).start();
  }, [slideAnim]);

  const dismissPreview = useCallback(() => {
    Animated.timing(slideAnim, {
      toValue:         PREVIEW_HEIGHT,
      duration:        200,
      useNativeDriver: true,
    }).start(() => setSelected(null));
  }, [slideAnim]);

  const recenterUser = useCallback(() => {
    mapRef.current?.animateToRegion(
      {
        latitude:       userLat,
        longitude:      userLng,
        latitudeDelta:  0.025,
        longitudeDelta: 0.025,
      },
      350,
    );
  }, [userLat, userLng]);

  return (
    <View style={styles.container}>
      {/* ── Map ──────────────────────────────────────────────────────────── */}
      <MapView
        ref={mapRef}
        style={styles.map}
        initialRegion={initialRegion}
        onPress={selected ? dismissPreview : undefined}
        showsUserLocation
        showsMyLocationButton={false} // we provide our own recenter button
        showsCompass
        showsScale={Platform.OS === 'ios'}
        toolbarEnabled={false}        // hides Android Google Maps toolbar
      >
        {results.map((r) => (
          <Marker
            key={r.inventoryItemId}
            coordinate={{ latitude: r.latitude, longitude: r.longitude }}
            onPress={() => selectMarker(r)}
            tracksViewChanges={false} // critical for list-scroll performance
            anchor={{ x: 0.5, y: 1 }}
          >
            <PharmacyPin
              inStock={r.inStock}
              selected={selected?.inventoryItemId === r.inventoryItemId}
            />
          </Marker>
        ))}
      </MapView>

      {/* ── Result count chip (top centre) ───────────────────────────────── */}
      <View style={styles.countChip}>
        <Ionicons name="business-outline" size={13} color={Colors.primary} />
        <Text style={styles.countText}>
          {results.length} {results.length === 1 ? 'pharmacy' : 'pharmacies'}
        </Text>
      </View>

      {/* ── Recenter button (bottom-right, above preview) ─────────────────── */}
      <Pressable style={styles.recenterBtn} onPress={recenterUser}>
        <Ionicons name="locate" size={20} color={Colors.primary} />
      </Pressable>

      {/* ── Slide-up preview card ─────────────────────────────────────────── */}
      <Animated.View
        style={[
          styles.previewWrapper,
          { transform: [{ translateY: slideAnim }] },
        ]}
        pointerEvents={selected ? 'auto' : 'none'}
      >
        {selected && (
          <PreviewCard result={selected} onClose={dismissPreview} />
        )}
      </Animated.View>

      {/* ── Empty overlay ─────────────────────────────────────────────────── */}
      {results.length === 0 && (
        <View style={styles.emptyOverlay}>
          <Ionicons name="search-outline" size={32} color={Colors.textMuted} />
          <Text style={styles.emptyText}>No pharmacies found in this area</Text>
        </View>
      )}
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1 },
  map:       { flex: 1 },

  // ── Marker pin ──────────────────────────────────────────────────────────────
  pin: {
    width:           34,
    height:          34,
    borderRadius:    17,
    alignItems:      'center',
    justifyContent:  'center',
    borderWidth:     2.5,
    borderColor:     '#fff',
    ...Shadow.sm,
  },
  pinActive:   { backgroundColor: Colors.primary },
  pinOut:      { backgroundColor: Colors.textMuted },
  pinSelected: {
    width:        42,
    height:       42,
    borderRadius: 21,
    borderWidth:  3,
  },
  // Animated ring around selected pin (static approximation)
  pinRing: {
    position:    'absolute',
    width:       56,
    height:      56,
    borderRadius: 28,
    borderWidth:  2,
    borderColor:  Colors.primary,
    opacity:      0.3,
  },

  // ── Count chip ──────────────────────────────────────────────────────────────
  countChip: {
    position:          'absolute',
    top:               Spacing.md,
    alignSelf:         'center',
    flexDirection:     'row',
    alignItems:        'center',
    gap:               Spacing.xs,
    backgroundColor:   Colors.surface,
    paddingHorizontal: Spacing.md,
    paddingVertical:   Spacing.xs + 2,
    borderRadius:      Radius.full,
    borderWidth:       1,
    borderColor:       Colors.border,
    ...Shadow.sm,
  },
  countText: {
    fontSize:   FontSize.xs,
    fontWeight: FontWeight.semibold,
    color:      Colors.text,
  },

  // ── Recenter FAB ────────────────────────────────────────────────────────────
  recenterBtn: {
    position:        'absolute',
    right:           Spacing.md,
    bottom:          PREVIEW_HEIGHT + Spacing.xl,
    width:           44,
    height:          44,
    borderRadius:    22,
    backgroundColor: Colors.surface,
    alignItems:      'center',
    justifyContent:  'center',
    borderWidth:     1,
    borderColor:     Colors.border,
    ...Shadow.md,
  },

  // ── Preview wrapper (full-width, slides from bottom) ────────────────────────
  previewWrapper: {
    position: 'absolute',
    bottom:   0,
    left:     0,
    right:    0,
  },

  // ── Preview card ────────────────────────────────────────────────────────────
  previewCard: {
    backgroundColor:      Colors.surface,
    borderTopLeftRadius:  Radius.xl,
    borderTopRightRadius: Radius.xl,
    paddingHorizontal:    Spacing.md,
    paddingBottom:        Spacing.xl,
    borderTopWidth:       1,
    borderColor:          Colors.border,
    ...Shadow.lg,
  },

  handleRow: {
    flexDirection:   'row',
    alignItems:      'center',
    justifyContent:  'center',
    paddingTop:      Spacing.sm,
    paddingBottom:   Spacing.sm,
  },
  handleBar: {
    width:           36,
    height:          4,
    borderRadius:    2,
    backgroundColor: Colors.border,
  },
  closeBtn: {
    position: 'absolute',
    right:    0,
    top:      Spacing.xs,
    padding:  Spacing.xs,
  },

  previewTopRow: {
    flexDirection: 'row',
    alignItems:    'flex-start',
    marginBottom:  Spacing.sm,
  },
  previewDrug: {
    fontSize:   FontSize.lg,
    fontWeight: FontWeight.bold,
    color:      Colors.text,
  },
  previewFormStrength: {
    fontSize:  FontSize.sm,
    color:     Colors.textSecondary,
    marginTop: 2,
  },
  previewPriceCol: {
    alignItems: 'flex-end',
    gap:        Spacing.xs,
    marginLeft: Spacing.sm,
  },
  previewPrice: {
    fontSize:   FontSize.xl,
    fontWeight: FontWeight.bold,
    color:      Colors.text,
  },

  previewPharmacyRow: {
    flexDirection:   'row',
    alignItems:      'flex-start',
    marginBottom:    Spacing.md,
    paddingBottom:   Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  previewPharmacyName: {
    fontSize:     FontSize.sm,
    fontWeight:   FontWeight.semibold,
    color:        Colors.text,
    marginBottom: 3,
  },
  previewMetaRow: {
    flexDirection: 'row',
    alignItems:    'center',
    gap:           Spacing.xs,
  },
  statusDot:    { width: 6, height: 6, borderRadius: 3 },
  previewHours: { fontSize: FontSize.xs, fontWeight: FontWeight.medium },
  previewDist:  { fontSize: FontSize.xs, color: Colors.textMuted },

  previewActions: {
    flexDirection: 'row',
    gap:           Spacing.sm,
  },
  detailBtn: {
    flex:              1,
    flexDirection:     'row',
    alignItems:        'center',
    justifyContent:    'center',
    gap:               Spacing.xs,
    borderWidth:       1.5,
    borderColor:       Colors.primary,
    borderRadius:      Radius.md,
    paddingVertical:   Spacing.sm + 2,
  },
  detailBtnText: {
    fontSize:   FontSize.sm,
    color:      Colors.primary,
    fontWeight: FontWeight.semibold,
  },
  reserveBtn: {
    flex:              1,
    flexDirection:     'row',
    alignItems:        'center',
    justifyContent:    'center',
    gap:               Spacing.xs,
    backgroundColor:   Colors.primary,
    borderRadius:      Radius.md,
    paddingVertical:   Spacing.sm + 2,
  },
  reserveBtnDisabled: { backgroundColor: Colors.textMuted },
  reserveBtnText: {
    fontSize:   FontSize.sm,
    color:      '#fff',
    fontWeight: FontWeight.bold,
  },

  // ── Empty overlay ────────────────────────────────────────────────────────────
  emptyOverlay: {
    position:       'absolute',
    top:            0,
    left:           0,
    right:          0,
    bottom:         0,
    alignItems:     'center',
    justifyContent: 'center',
    gap:            Spacing.sm,
    backgroundColor: 'rgba(248, 250, 252, 0.85)',
  },
  emptyText: {
    fontSize:   FontSize.md,
    color:      Colors.textSecondary,
    fontWeight: FontWeight.medium,
  },
});
