import { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useLocation } from '@/hooks/useLocation';
import { scanPrescription } from '@/services/ocr.service';
import {
  Colors, FontSize, FontWeight, Radius, Shadow, Spacing,
} from '@/constants/theme';

export default function ScanScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { lat, lng } = useLocation();

  const [image,    setImage]    = useState<string | null>(null);
  const [drugs,    setDrugs]    = useState<string[]>(['']);
  const [scanning, setScanning] = useState(false);
  const [loading,  setLoading]  = useState(false);

  const scanAnim = useRef(new Animated.Value(0)).current;

  const effectiveLat = lat ?? -17.8292;
  const effectiveLng = lng ?? 31.0522;

  // ── Image picker ─────────────────────────────────────────────────────────

  const pickImage = async (fromCamera: boolean) => {
    if (fromCamera) {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission required', 'Camera access is needed to take a prescription photo.');
        return;
      }
    } else {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission required', 'Photo library access is needed to select a prescription image.');
        return;
      }
    }

    const result = fromCamera
      ? await ImagePicker.launchCameraAsync({ mediaTypes: 'images', quality: 0.8, allowsEditing: false })
      : await ImagePicker.launchImageLibraryAsync({ mediaTypes: 'images', quality: 0.8, allowsEditing: false });

    if (!result.canceled && result.assets.length > 0) {
      const uri = result.assets[0].uri;
      setImage(uri);
      await runOcr(uri);
    }
  };

  const promptImageSource = () => {
    Alert.alert('Add Prescription', 'Choose a photo source', [
      { text: 'Take Photo',    onPress: () => pickImage(true)  },
      { text: 'Photo Library', onPress: () => pickImage(false) },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  // ── OCR ──────────────────────────────────────────────────────────────────

  const runOcr = async (uri: string) => {
    setScanning(true);

    // Pulse animation while scanning
    Animated.loop(
      Animated.sequence([
        Animated.timing(scanAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
        Animated.timing(scanAnim, { toValue: 0, duration: 800, useNativeDriver: true }),
      ]),
    ).start();

    try {
      const result = await scanPrescription(uri);

      scanAnim.stopAnimation();
      scanAnim.setValue(0);

      if (result.drugs.length === 0) {
        Alert.alert(
          'Could not read prescription',
          'No medicines were detected. Please type them in manually or try a clearer photo.',
        );
        setDrugs(['']);
      } else {
        setDrugs(result.drugs);
      }
    } catch (err: any) {
      scanAnim.stopAnimation();
      scanAnim.setValue(0);
      Alert.alert(
        'Scan failed',
        err?.message ?? 'Could not scan the prescription. Please enter medicines manually.',
      );
      setDrugs(['']);
    } finally {
      setScanning(false);
    }
  };

  // ── Drug list helpers ─────────────────────────────────────────────────────

  const addDrug    = () => setDrugs((p) => [...p, '']);
  const updateDrug = (i: number, v: string) => setDrugs((p) => p.map((d, idx) => idx === i ? v : d));
  const removeDrug = (i: number) => setDrugs((p) => p.filter((_, idx) => idx !== i));

  // ── Search ───────────────────────────────────────────────────────────────

  const handleSearch = () => {
    const filled = drugs.map((d) => d.trim()).filter(Boolean);
    if (filled.length === 0) {
      Alert.alert('No medicines entered', 'Add at least one medicine name to search.');
      return;
    }
    setLoading(true);
    router.push({
      pathname: '/search/multi-results',
      params: {
        drugs: JSON.stringify(filled),
        lat:   String(effectiveLat),
        lng:   String(effectiveLng),
      },
    });
    setLoading(false);
  };

  const filledCount = drugs.filter((d) => d.trim()).length;

  // ── Scan overlay opacity ─────────────────────────────────────────────────

  const scanOpacity = scanAnim.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] });

  return (
    <View style={[styles.container, { paddingBottom: insets.bottom }]}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >

        {/* ── Header ─────────────────────────────────────────────────── */}
        <View style={styles.header}>
          <View style={styles.headerIcon}>
            <Ionicons name="scan-outline" size={26} color="#fff" />
          </View>
          <Text style={styles.headerTitle}>Scan Prescription</Text>
          <Text style={styles.headerSub}>
            Take a photo and we'll automatically read the medicines for you
          </Text>
        </View>

        {/* ── Prescription photo ──────────────────────────────────────── */}
        <View style={styles.card}>
          <Text style={styles.cardLabel}>Prescription Photo</Text>

          {image ? (
            <View style={styles.imageWrap}>
              <Image source={{ uri: image }} style={styles.prescriptionImage} resizeMode="cover" />

              {/* Scanning overlay */}
              {scanning && (
                <Animated.View style={[styles.scanOverlay, { opacity: scanOpacity }]}>
                  <View style={styles.scanContent}>
                    <ActivityIndicator color="#fff" size="large" />
                    <Text style={styles.scanText}>Reading prescription…</Text>
                    <Text style={styles.scanSub}>Claude AI is extracting medicines</Text>
                  </View>
                  {/* Scan line animation */}
                  <Animated.View
                    style={[
                      styles.scanLine,
                      {
                        transform: [{
                          translateY: scanAnim.interpolate({
                            inputRange: [0, 1],
                            outputRange: [0, 180],
                          }),
                        }],
                      },
                    ]}
                  />
                </Animated.View>
              )}

              {!scanning && (
                <Pressable style={styles.retakeBtn} onPress={promptImageSource}>
                  <Ionicons name="camera-outline" size={14} color="#fff" />
                  <Text style={styles.retakeBtnText}>Retake</Text>
                </Pressable>
              )}
            </View>
          ) : (
            <Pressable
              style={({ pressed }) => [styles.imagePicker, pressed && { opacity: 0.75 }]}
              onPress={promptImageSource}
            >
              <View style={styles.imagePickerIconWrap}>
                <Ionicons name="camera-outline" size={34} color={Colors.primary} />
              </View>
              <Text style={styles.imagePickerTitle}>Take or Upload a Photo</Text>
              <Text style={styles.imagePickerSub}>
                We'll automatically read the medicines from your prescription
              </Text>
            </Pressable>
          )}
        </View>

        {/* ── Medicines list ──────────────────────────────────────────── */}
        <View style={styles.card}>
          <View style={styles.cardLabelRow}>
            <Text style={styles.cardLabel}>Medicines</Text>
            {filledCount > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{filledCount}</Text>
              </View>
            )}
            {scanning && (
              <View style={styles.scanningPill}>
                <ActivityIndicator size="small" color={Colors.primary} style={{ transform: [{ scale: 0.7 }] }} />
                <Text style={styles.scanningPillText}>Scanning…</Text>
              </View>
            )}
          </View>

          {scanning ? (
            // Skeleton placeholders while scanning
            [0, 1, 2].map((i) => (
              <View key={i} style={styles.skeletonRow}>
                <View style={styles.skeletonNum} />
                <View style={[styles.skeletonBar, { width: `${60 + i * 12}%` }]} />
              </View>
            ))
          ) : (
            <>
              {drugs.map((drug, index) => (
                <View key={index} style={styles.drugRow}>
                  <View style={styles.drugNumWrap}>
                    <Text style={styles.drugNum}>{index + 1}</Text>
                  </View>
                  <TextInput
                    style={styles.drugInput}
                    value={drug}
                    onChangeText={(v) => updateDrug(index, v)}
                    placeholder="e.g. Amoxicillin 500mg"
                    placeholderTextColor={Colors.textMuted}
                    autoCapitalize="words"
                    returnKeyType="next"
                  />
                  {drugs.length > 1 && (
                    <Pressable onPress={() => removeDrug(index)} hitSlop={8} style={styles.removeBtn}>
                      <Ionicons name="close-circle" size={20} color={Colors.textMuted} />
                    </Pressable>
                  )}
                </View>
              ))}

              <Pressable
                style={({ pressed }) => [styles.addBtn, pressed && { opacity: 0.7 }]}
                onPress={addDrug}
              >
                <Ionicons name="add-circle-outline" size={18} color={Colors.primary} />
                <Text style={styles.addBtnText}>Add another medicine</Text>
              </Pressable>
            </>
          )}
        </View>

      </ScrollView>

      {/* ── Search CTA ─────────────────────────────────────────────────── */}
      <View style={[styles.ctaBar, { paddingBottom: Math.max(insets.bottom, Spacing.md) }]}>
        <Pressable
          style={({ pressed }) => [
            styles.searchBtn,
            (filledCount === 0 || scanning) && styles.searchBtnDisabled,
            pressed && filledCount > 0 && !scanning && { opacity: 0.88 },
          ]}
          onPress={handleSearch}
          disabled={filledCount === 0 || loading || scanning}
        >
          {loading ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : scanning ? (
            <>
              <ActivityIndicator color="#fff" size="small" />
              <Text style={styles.searchBtnText}>Scanning prescription…</Text>
            </>
          ) : (
            <>
              <Ionicons name="search-outline" size={20} color="#fff" />
              <Text style={styles.searchBtnText}>
                {filledCount > 0
                  ? `Find Pharmacies · ${filledCount} medicine${filledCount > 1 ? 's' : ''}`
                  : 'Scan or enter medicines above'}
              </Text>
            </>
          )}
        </Pressable>
      </View>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll:    { padding: Spacing.md, gap: Spacing.md, paddingBottom: Spacing.xl },

  // Header
  header: {
    backgroundColor: Colors.primary,
    borderRadius:    Radius.xl,
    padding:         Spacing.lg,
    alignItems:      'center',
    gap:             Spacing.xs,
  },
  headerIcon: {
    width:           52,
    height:          52,
    borderRadius:    26,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent:  'center',
    alignItems:      'center',
    marginBottom:    Spacing.xs,
  },
  headerTitle: { fontSize: FontSize.xl, fontWeight: FontWeight.bold, color: '#fff' },
  headerSub: {
    fontSize:  FontSize.sm,
    color:     'rgba(255,255,255,0.8)',
    textAlign: 'center',
    lineHeight: FontSize.sm * 1.55,
  },

  // Card
  card: {
    backgroundColor: Colors.surface,
    borderRadius:    Radius.lg,
    padding:         Spacing.md,
    borderWidth:     1,
    borderColor:     Colors.border,
    gap:             Spacing.sm,
    ...Shadow.sm,
  },
  cardLabelRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs },
  cardLabel: {
    flex:          1,
    fontSize:      FontSize.xs,
    fontWeight:    FontWeight.bold,
    color:         Colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  badge: {
    backgroundColor: Colors.primary,
    borderRadius:    Radius.full,
    minWidth:        20,
    height:          20,
    justifyContent:  'center',
    alignItems:      'center',
    paddingHorizontal: 4,
  },
  badgeText: { fontSize: 11, color: '#fff', fontWeight: FontWeight.bold },

  scanningPill: {
    flexDirection:   'row',
    alignItems:      'center',
    gap:             4,
    backgroundColor: Colors.primaryLight ?? '#e6f4f3',
    borderRadius:    Radius.full,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 3,
  },
  scanningPillText: { fontSize: 11, color: Colors.primary, fontWeight: FontWeight.semibold },

  // Image
  imagePicker: {
    borderWidth:     2,
    borderColor:     Colors.border,
    borderStyle:     'dashed',
    borderRadius:    Radius.lg,
    paddingVertical: Spacing.xl,
    alignItems:      'center',
    gap:             Spacing.xs,
    backgroundColor: Colors.background,
  },
  imagePickerIconWrap: {
    width:           68,
    height:          68,
    borderRadius:    34,
    backgroundColor: Colors.primaryLight ?? '#e6f4f3',
    justifyContent:  'center',
    alignItems:      'center',
    marginBottom:    Spacing.xs,
  },
  imagePickerTitle: { fontSize: FontSize.md, fontWeight: FontWeight.semibold, color: Colors.text },
  imagePickerSub: {
    fontSize:  FontSize.sm,
    color:     Colors.textMuted,
    textAlign: 'center',
    paddingHorizontal: Spacing.lg,
    lineHeight: FontSize.sm * 1.5,
  },
  imageWrap:         { borderRadius: Radius.lg, overflow: 'hidden' },
  prescriptionImage: { width: '100%', height: 220, borderRadius: Radius.lg },

  // Scan overlay
  scanOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15, 118, 110, 0.85)',
    justifyContent:  'center',
    alignItems:      'center',
    borderRadius:    Radius.lg,
    overflow:        'hidden',
  },
  scanContent: { alignItems: 'center', gap: Spacing.sm },
  scanText:    { color: '#fff', fontSize: FontSize.md, fontWeight: FontWeight.bold },
  scanSub:     { color: 'rgba(255,255,255,0.75)', fontSize: FontSize.xs },
  scanLine: {
    position:        'absolute',
    top:             0,
    left:            0,
    right:           0,
    height:          2,
    backgroundColor: 'rgba(255,255,255,0.6)',
  },
  retakeBtn: {
    position:          'absolute',
    bottom:            Spacing.sm,
    right:             Spacing.sm,
    flexDirection:     'row',
    alignItems:        'center',
    gap:               4,
    backgroundColor:   'rgba(0,0,0,0.55)',
    borderRadius:      Radius.full,
    paddingHorizontal: Spacing.sm,
    paddingVertical:   6,
  },
  retakeBtnText: { color: '#fff', fontSize: FontSize.xs, fontWeight: FontWeight.semibold },

  // Skeleton
  skeletonRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs, height: 44 },
  skeletonNum: { width: 28, height: 28, borderRadius: 14, backgroundColor: '#e5e7eb' },
  skeletonBar: { height: 20, borderRadius: Radius.sm, backgroundColor: '#e5e7eb' },

  // Drug rows
  drugRow:    { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs },
  drugNumWrap: {
    width:           28,
    height:          28,
    borderRadius:    14,
    backgroundColor: Colors.primaryLight ?? '#e6f4f3',
    justifyContent:  'center',
    alignItems:      'center',
    flexShrink:      0,
  },
  drugNum:  { fontSize: FontSize.xs, fontWeight: FontWeight.bold, color: Colors.primary },
  drugInput: {
    flex:              1,
    height:            44,
    backgroundColor:   Colors.background,
    borderWidth:       1,
    borderColor:       Colors.border,
    borderRadius:      Radius.md,
    paddingHorizontal: Spacing.sm,
    fontSize:          FontSize.md,
    color:             Colors.text,
  },
  removeBtn: { flexShrink: 0, padding: 2 },
  addBtn: {
    flexDirection:   'row',
    alignItems:      'center',
    justifyContent:  'center',
    gap:             Spacing.xs,
    paddingVertical: Spacing.sm,
    borderWidth:     1.5,
    borderStyle:     'dashed',
    borderColor:     Colors.primary,
    borderRadius:    Radius.md,
    backgroundColor: Colors.primaryLight ?? '#e6f4f3',
  },
  addBtnText: { fontSize: FontSize.sm, color: Colors.primary, fontWeight: FontWeight.semibold },

  // CTA
  ctaBar: {
    paddingHorizontal: Spacing.md,
    paddingTop:        Spacing.md,
    borderTopWidth:    1,
    borderTopColor:    Colors.border,
    backgroundColor:   Colors.surface,
  },
  searchBtn: {
    flexDirection:   'row',
    alignItems:      'center',
    justifyContent:  'center',
    gap:             Spacing.sm,
    backgroundColor: Colors.primary,
    borderRadius:    Radius.lg,
    paddingVertical: Spacing.md + 4,
    ...Shadow.md,
  },
  searchBtnDisabled: { backgroundColor: Colors.textMuted, ...Shadow.xs },
  searchBtnText: {
    color:         '#fff',
    fontSize:      FontSize.lg,
    fontWeight:    FontWeight.bold,
    letterSpacing: -0.2,
  },
});
