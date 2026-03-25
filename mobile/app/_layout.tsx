import { useEffect } from 'react';
import { Image, Platform, StyleSheet, View } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { QueryClientProvider } from '@tanstack/react-query';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { queryClient } from '@/lib/queryClient';
import { AuthProvider, useAuth } from '@/context/auth.context';

const PRIMARY = '#0f766e';

// ─── Branded loading screen ───────────────────────────────────────────────────

function SplashLoading() {
  return (
    <View style={styles.splash}>
      <View style={styles.logoWrap}>
        <Image
          source={require('../assets/logo.png')}
          style={styles.logo}
          resizeMode="contain"
        />
      </View>
    </View>
  );
}

// ─── Header logo ──────────────────────────────────────────────────────────────

function HeaderLogo() {
  return (
    <Image
      source={require('../assets/logo.png')}
      style={styles.headerLogo}
      resizeMode="contain"
    />
  );
}

// ─── Auth + onboarding routing ────────────────────────────────────────────────

function RootNavigator() {
  const { user, isLoading, hasSeenOnboarding } = useAuth();
  const router   = useRouter();
  const segments = useSegments();

  useEffect(() => {
    if (isLoading) return;

    const inOnboarding = segments[0] === '(onboarding)';
    const inAuth       = segments[0] === '(auth)';

    if (!hasSeenOnboarding && !inOnboarding) {
      router.replace('/(onboarding)');
      return;
    }

    if (hasSeenOnboarding && !user && !inAuth) {
      router.replace('/(auth)/login');
      return;
    }

    if (hasSeenOnboarding && user && (inAuth || inOnboarding)) {
      router.replace('/(tabs)');
    }
  }, [user, isLoading, hasSeenOnboarding, segments]);

  if (isLoading) return <SplashLoading />;

  const headerBase = {
    headerStyle:     { backgroundColor: PRIMARY },
    headerTintColor: '#fff' as const,
    headerBackTitle: '',
    headerTitleStyle: { color: '#fff', fontWeight: '700' as const },
    headerTitleAlign: 'center' as const,
  };

  return (
    <Stack screenOptions={{ headerShown: false, headerBackTitle: '', headerBackButtonDisplayMode: 'minimal' }}>
      <Stack.Screen name="(onboarding)" />
      <Stack.Screen name="(auth)" />
      <Stack.Screen name="(tabs)" />
      <Stack.Screen
        name="search/results"
        options={{
          ...headerBase,
          headerShown:  true,
          headerTitle:  () => <HeaderLogo />,
          presentation: 'card',
        }}
      />
      <Stack.Screen
        name="pharmacy/[id]"
        options={{
          ...headerBase,
          headerShown:  true,
          headerTitle:  () => <HeaderLogo />,
        }}
      />
      <Stack.Screen
        name="reservation/new"
        options={{
          ...headerBase,
          headerShown:  true,
          title:        'Reserve Medicine',
          presentation: 'modal',
        }}
      />
      <Stack.Screen
        name="inventory/new"
        options={{
          ...headerBase,
          headerShown:  true,
          title:        'Add Inventory',
          presentation: 'modal',
        }}
      />
      <Stack.Screen
        name="inventory/edit"
        options={{
          ...headerBase,
          headerShown:  true,
          title:        'Edit Item',
          presentation: 'modal',
        }}
      />
      <Stack.Screen
        name="search/prescription"
        options={{
          ...headerBase,
          headerShown:  true,
          title:        'Scan Prescription',
          presentation: 'modal',
        }}
      />
      <Stack.Screen
        name="search/multi-results"
        options={{
          ...headerBase,
          headerShown:  true,
          headerTitle:  () => <HeaderLogo />,
          presentation: 'card',
        }}
      />
    </Stack>
  );
}

// ─── Root layout ──────────────────────────────────────────────────────────────

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <StatusBar style="light" />
          <RootNavigator />
        </AuthProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  // Loading splash
  splash: {
    flex:            1,
    backgroundColor: PRIMARY,
    justifyContent:  'center',
    alignItems:      'center',
  },
  logoWrap: {
    width:           160,
    height:          160,
    borderRadius:    80,
    borderWidth:     2,
    borderColor:     'rgba(255,255,255,0.35)',
    overflow:        'hidden',
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  logo: {
    width:    320,
    height:   320,
    position: 'absolute',
    top:      -80,
    left:     -80,
  },
  // Nav header logo
  headerLogo: {
    width:  140,
    height: 38,
  },
});
