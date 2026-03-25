import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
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
import {
  Colors, FontSize, FontWeight, Radius, Shadow, Spacing,
} from '@/constants/theme';

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function PrescriptionScreen() {
  const router  = useRouter();
  const insets  = useSafeAreaInsets();
  const { lat, lng } = useLocation();

  const [image,   setImage]   = useState<string | null>(null);
  const [drugs,   setDrugs]   = useState<string[]>(['', '', '']);
  const [loading, setLoading] = useState(false);

  const effectiveLat = lat  ?? -17.8292;
  const effectiveLng = lng  ?? 31.0522;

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
        Alert.alert('Permission required', 'Photo library access is needed to select a prescription photo.');
        return;
      }
    }

    const result = fromCamera
      ? await ImagePicker.launchCameraAsync({
          mediaTypes: 'images',
          quality: 0.7,
          allowsEditing: false,
        })
      : await ImagePicker.launchImageLibraryAsync({
          mediaTypes: 'images',
          quality: 0.7,
          allowsEditing: false,
        });

    if (!result.canceled && result.assets.length > 0) {
      setImage(result.assets[0].uri);
    }
  };

  const promptImageSource = () => {
    Alert.alert('Add Prescription', 'Choose a photo source', [
      { text: 'Camera',        onPress: () => pickImage(true)  },
      { text: 'Photo Library', onPress: () => pickImage(false) },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const addDrug = () => setDrugs((prev) => [...prev, '']);

  const updateDrug = (index: number, value: string) =>
    setDrugs((prev) => prev.map((d, i) => (i === index ? value : d)));

  const removeDrug = (index: number) =>
    setDrugs((prev) => prev.filter((_, i) => i !== index));

  const handleSearch = () => {
    const filled = drugs.map((d) => d.trim()).filter(Boolean);
    if (filled.length === 0) {
      Alert.alert('No drugs entered', 'Please add at least one medicine name.');
      return;
    }
    setLoading(true);
    // Navigate to multi-results; state is passed via params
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

  return (
    <View style={[styles.container, { paddingBottom: insets.bottom }]}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* ── Header ──────────────────────────────────────────────────── */}
        <View style={styles.header}>
          <View style={styles.headerIcon}>
            <Ionicons name="document-text-outline" size={26} color={Colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.headerTitle}>Scan Prescription</Text>
            <Text style={styles.headerSub}>
              Take a photo of your prescription, then enter the drug names to find pharmacies that stock them all.
            </Text>
          </View>
        </View>

        {/* ── Prescription image ──────────────────────────────────────── */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Prescription Photo (optional)</Text>
          {image ? (
            <View style={styles.imageWrap}>
              <Image source={{ uri: image }} style={styles.prescriptionImage} resizeMode="cover" />
              <Pressable style={styles.imageOverlayBtn} onPress={promptImageSource}>
                <Ionicons name="camera-outline" size={16} color="#fff" />
                <Text style={styles.imageOverlayText}>Change</Text>
              </Pressable>
            </View>
          ) : (
            <Pressable
              style={({ pressed }) => [styles.imagePicker, pressed && { opacity: 0.7 }]}
              onPress={promptImageSource}
            >
              <Ionicons name="camera-outline" size={36} color={Colors.textMuted} />
              <Text style={styles.imagePickerTitle}>Add Prescription Photo</Text>
              <Text style={styles.imagePickerSub}>Camera or Photo Library</Text>
            </Pressable>
          )}
        </View>

        {/* ── Drug list ───────────────────────────────────────────────── */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Medicines on Prescription</Text>
          <Text style={styles.sectionHint}>
            Enter each drug name from your prescription below.
          </Text>

          {drugs.map((drug, index) => (
            <View key={index} style={styles.drugRow}>
              <View style={styles.drugNumWrap}>
                <Text style={styles.drugNum}>{index + 1}</Text>
              </View>
              <TextInput
                style={styles.drugInput}
                value={drug}
                onChangeText={(v) => updateDrug(index, v)}
                placeholder={`Medicine ${index + 1}…`}
                placeholderTextColor={Colors.textMuted}
                autoCapitalize="words"
                returnKeyType="next"
              />
              {drugs.length > 1 && (
                <Pressable
                  style={styles.removeBtn}
                  onPress={() => removeDrug(index)}
                  hitSlop={8}
                >
                  <Ionicons name="close-circle" size={20} color={Colors.textMuted} />
                </Pressable>
              )}
            </View>
          ))}

          <Pressable
            style={({ pressed }) => [styles.addDrugBtn, pressed && { opacity: 0.7 }]}
            onPress={addDrug}
          >
            <Ionicons name="add-circle-outline" size={18} color={Colors.primary} />
            <Text style={styles.addDrugText}>Add another medicine</Text>
          </Pressable>
        </View>
      </ScrollView>

      {/* ── Search CTA ──────────────────────────────────────────────────── */}
      <View style={styles.ctaBar}>
        <Pressable
          style={({ pressed }) => [
            styles.searchBtn,
            filledCount === 0 && styles.searchBtnDisabled,
            pressed && filledCount > 0 && { opacity: 0.88 },
          ]}
          onPress={handleSearch}
          disabled={filledCount === 0 || loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <>
              <Ionicons name="search-outline" size={20} color="#fff" />
              <Text style={styles.searchBtnText}>
                Find Pharmacies
                {filledCount > 0 ? ` · ${filledCount} drug${filledCount > 1 ? 's' : ''}` : ''}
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
  scroll:    { padding: Spacing.md, gap: Spacing.md },

  // ── Header ──────────────────────────────────────────────────────────────────
  header: {
    flexDirection:  'row',
    alignItems:     'flex-start',
    gap:            Spacing.sm,
    backgroundColor: Colors.surface,
    borderRadius:   Radius.lg,
    padding:        Spacing.md,
    borderWidth:    1,
    borderColor:    Colors.border,
    ...Shadow.sm,
  },
  headerIcon: {
    width:           44,
    height:          44,
    borderRadius:    Radius.md,
    backgroundColor: Colors.primaryLight,
    justifyContent:  'center',
    alignItems:      'center',
    flexShrink:      0,
  },
  headerTitle: {
    fontSize:     FontSize.lg,
    fontWeight:   FontWeight.bold,
    color:        Colors.text,
    marginBottom: 4,
  },
  headerSub: {
    fontSize:   FontSize.sm,
    color:      Colors.textSecondary,
    lineHeight: FontSize.sm * 1.5,
  },

  // ── Section ─────────────────────────────────────────────────────────────────
  section: {
    backgroundColor: Colors.surface,
    borderRadius:    Radius.lg,
    padding:         Spacing.md,
    borderWidth:     1,
    borderColor:     Colors.border,
    gap:             Spacing.sm,
    ...Shadow.sm,
  },
  sectionLabel: {
    fontSize:      FontSize.xs,
    fontWeight:    FontWeight.bold,
    color:         Colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  sectionHint: {
    fontSize:    FontSize.sm,
    color:       Colors.textSecondary,
    marginTop:   -4,
  },

  // ── Image picker ────────────────────────────────────────────────────────────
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
  imagePickerTitle: {
    fontSize:   FontSize.md,
    fontWeight: FontWeight.semibold,
    color:      Colors.textSecondary,
  },
  imagePickerSub: {
    fontSize: FontSize.xs,
    color:    Colors.textMuted,
  },
  imageWrap: {
    position:     'relative',
    borderRadius: Radius.lg,
    overflow:     'hidden',
  },
  prescriptionImage: {
    width:  '100%',
    height: 200,
    borderRadius: Radius.lg,
  },
  imageOverlayBtn: {
    position:      'absolute',
    bottom:        Spacing.sm,
    right:         Spacing.sm,
    flexDirection: 'row',
    alignItems:    'center',
    gap:           4,
    backgroundColor: 'rgba(0,0,0,0.55)',
    borderRadius:  Radius.full,
    paddingHorizontal: Spacing.sm,
    paddingVertical:   6,
  },
  imageOverlayText: {
    color:      '#fff',
    fontSize:   FontSize.xs,
    fontWeight: FontWeight.semibold,
  },

  // ── Drug rows ───────────────────────────────────────────────────────────────
  drugRow: {
    flexDirection: 'row',
    alignItems:    'center',
    gap:           Spacing.xs,
  },
  drugNumWrap: {
    width:           28,
    height:          28,
    borderRadius:    14,
    backgroundColor: Colors.primaryLight,
    justifyContent:  'center',
    alignItems:      'center',
    flexShrink:      0,
  },
  drugNum: {
    fontSize:   FontSize.xs,
    fontWeight: FontWeight.bold,
    color:      Colors.primary,
  },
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

  addDrugBtn: {
    flexDirection:  'row',
    alignItems:     'center',
    justifyContent: 'center',
    gap:            Spacing.xs,
    paddingVertical: Spacing.sm,
    borderWidth:    1.5,
    borderStyle:    'dashed',
    borderColor:    Colors.primary,
    borderRadius:   Radius.md,
    backgroundColor: Colors.primaryMuted,
  },
  addDrugText: {
    fontSize:   FontSize.sm,
    color:      Colors.primary,
    fontWeight: FontWeight.semibold,
  },

  // ── CTA ─────────────────────────────────────────────────────────────────────
  ctaBar: {
    padding:         Spacing.md,
    borderTopWidth:  1,
    borderTopColor:  Colors.border,
    backgroundColor: Colors.surface,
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
  searchBtnDisabled: {
    backgroundColor: Colors.textMuted,
    ...Shadow.xs,
  },
  searchBtnText: {
    color:      '#fff',
    fontSize:   FontSize.lg,
    fontWeight: FontWeight.bold,
    letterSpacing: -0.2,
  },
});
