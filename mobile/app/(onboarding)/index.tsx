import { useRef, useState } from 'react';
import {
  Dimensions,
  FlatList,
  Image,
  ListRenderItem,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/context/auth.context';
import { Colors, FontSize, FontWeight, Radius, Spacing } from '@/constants/theme';

const { width: SCREEN_W } = Dimensions.get('window');

interface Slide {
  id:          string;
  emoji:       string;
  bg:          string;
  title:       string;
  description: string;
}

const SLIDES: Slide[] = [
  {
    id:          '1',
    emoji:       '💊',
    bg:          Colors.primaryLight,
    title:       'Find Medicine Fast',
    description: 'Search thousands of medicines across pharmacies near you. Type the name, brand, or even just "cough syrup" — we\'ll find it.',
  },
  {
    id:          '2',
    emoji:       '💰',
    bg:          '#DBEAFE',
    title:       'Compare Prices',
    description: 'See prices and availability at multiple pharmacies side by side. No more calling around — everything in one place.',
  },
  {
    id:          '3',
    emoji:       '📅',
    bg:          Colors.successLight,
    title:       'Reserve Ahead',
    description: 'Secure your medication before you travel. Pharmacies will hold your order for 4 hours so it\'s ready when you arrive.',
  },
];

export default function OnboardingScreen() {
  const router  = useRouter();
  const insets  = useSafeAreaInsets();
  const { markOnboardingComplete } = useAuth();
  const listRef = useRef<FlatList>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const isLast = activeIndex === SLIDES.length - 1;

  const goNext = () => {
    if (isLast) {
      handleFinish();
    } else {
      listRef.current?.scrollToIndex({ index: activeIndex + 1, animated: true });
    }
  };

  const handleFinish = async () => {
    await markOnboardingComplete();
    router.replace('/(auth)/login');
  };

  const renderSlide: ListRenderItem<Slide> = ({ item }) => (
    <View style={[styles.slide, { width: SCREEN_W }]}>
      <View style={[styles.illustration, { backgroundColor: item.bg }]}>
        <Text style={styles.emoji}>{item.emoji}</Text>
      </View>
      <Text style={styles.title}>{item.title}</Text>
      <Text style={styles.description}>{item.description}</Text>
    </View>
  );

  return (
    <View style={[styles.container, { paddingBottom: insets.bottom + Spacing.lg }]}>
      {/* ── Logo ─────────────────────────────────────────────────────────── */}
      <View style={styles.logoWrap}>
        <Image
          source={require('../../assets/logo.png')}
          style={styles.logo}
          resizeMode="contain"
        />
      </View>

      {/* Skip button */}
      <Pressable
        style={[styles.skipBtn, { paddingTop: insets.top + Spacing.sm }]}
        onPress={handleFinish}
      >
        <Text style={styles.skipText}>Skip</Text>
      </Pressable>

      {/* Slides */}
      <FlatList
        ref={listRef}
        data={SLIDES}
        keyExtractor={(s) => s.id}
        renderItem={renderSlide}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        scrollEnabled={false}
        style={styles.list}
        onMomentumScrollEnd={(e) => {
          setActiveIndex(Math.round(e.nativeEvent.contentOffset.x / SCREEN_W));
        }}
      />

      {/* Dots */}
      <View style={styles.dotsRow}>
        {SLIDES.map((_, i) => (
          <View
            key={i}
            style={[
              styles.dot,
              i === activeIndex ? styles.dotActive : styles.dotInactive,
            ]}
          />
        ))}
      </View>

      {/* CTA button */}
      <Pressable style={styles.ctaBtn} onPress={goNext}>
        <Text style={styles.ctaBtnText}>{isLast ? 'Get Started' : 'Next'}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex:            1,
    backgroundColor: Colors.background,
    alignItems:      'center',
  },
  logoWrap: {
    width:           160,
    height:          160,
    borderRadius:    80,
    borderWidth:     2,
    borderColor:     Colors.border,
    overflow:        'hidden',
    backgroundColor: Colors.primaryLight,
    marginTop:       Spacing.xl,
    marginBottom:    Spacing.md,
    alignSelf:       'center',
  },
  logo: {
    width:    320,
    height:   320,
    position: 'absolute',
    top:      -80,
    left:     -80,
  },
  skipBtn: {
    alignSelf:     'flex-end',
    paddingRight:  Spacing.lg,
    paddingBottom: Spacing.sm,
  },
  skipText: {
    fontSize:   FontSize.sm,
    color:      Colors.textMuted,
    fontWeight: FontWeight.medium,
  },
  list: { flexGrow: 0 },
  slide: {
    alignItems:  'center',
    paddingHorizontal: Spacing.xl,
  },
  illustration: {
    width:          SCREEN_W * 0.7,
    height:         SCREEN_W * 0.7,
    borderRadius:   Radius.xl * 2,
    justifyContent: 'center',
    alignItems:     'center',
    marginBottom:   Spacing.xl,
  },
  emoji: { fontSize: 88 },
  title: {
    fontSize:     FontSize.xxl,
    fontWeight:   FontWeight.bold,
    color:        Colors.text,
    textAlign:    'center',
    marginBottom: Spacing.md,
  },
  description: {
    fontSize:   FontSize.md,
    color:      Colors.textSecondary,
    textAlign:  'center',
    lineHeight: FontSize.md * 1.6,
  },

  dotsRow: {
    flexDirection:  'row',
    gap:            Spacing.xs,
    marginVertical: Spacing.xl,
  },
  dot:        { height: 8, borderRadius: Radius.full },
  dotActive:  { width: 24, backgroundColor: Colors.primary },
  dotInactive:{ width: 8,  backgroundColor: Colors.border },

  ctaBtn: {
    backgroundColor: Colors.primary,
    borderRadius:    Radius.full,
    paddingHorizontal: Spacing.xxl,
    paddingVertical:   Spacing.md,
    width:           SCREEN_W - Spacing.xl * 2,
    alignItems:      'center',
  },
  ctaBtnText: {
    color:      Colors.textInverse,
    fontWeight: FontWeight.bold,
    fontSize:   FontSize.lg,
  },
});
