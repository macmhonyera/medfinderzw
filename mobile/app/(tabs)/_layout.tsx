import { Image, Platform, StyleSheet, View } from 'react-native';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/context/auth.context';
import { Colors, FontSize } from '@/constants/theme';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

const PRIMARY = '#0f766e';

function tabIcon(focused: boolean, active: IconName, inactive: IconName) {
  return (
    <Ionicons
      name={focused ? active : inactive}
      size={24}
      color={focused ? Colors.primary : Colors.textMuted}
    />
  );
}

function HeaderLogo() {
  return (
    <View style={styles.headerLogoWrap}>
      <Image
        source={require('../../assets/logo.png')}
        style={styles.headerLogo}
        resizeMode="contain"
      />
    </View>
  );
}

export default function TabsLayout() {
  const { user } = useAuth();
  const isStaff = user?.role === 'PHARMACIST' || user?.role === 'ADMIN';

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor:   Colors.primary,
        tabBarInactiveTintColor: Colors.textMuted,
        tabBarLabelStyle:        { fontSize: FontSize.xxs, fontWeight: '600' },
        tabBarStyle: {
          borderTopWidth:  1,
          borderTopColor:  Colors.border,
          backgroundColor: Colors.surface,
          height:          Platform.OS === 'ios' ? 84 : 62,
          paddingBottom:   Platform.OS === 'ios' ? 24 : 8,
        },
        headerStyle: {
          backgroundColor: PRIMARY,
        },
        headerTintColor:  '#fff',
        headerTitleStyle: { fontWeight: '700', fontSize: FontSize.lg, color: '#fff' },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title:        'Search',
          headerShown:  false,
          tabBarIcon: ({ focused }) => tabIcon(focused, 'search', 'search-outline'),
        }}
      />
      <Tabs.Screen
        name="scan"
        options={{
          title:       'Scan Rx',
          headerTitle: () => <HeaderLogo />,
          tabBarIcon: ({ focused }) => tabIcon(focused, 'scan', 'scan-outline'),
        }}
      />
      <Tabs.Screen
        name="history"
        options={{
          title:      'History',
          headerTitle: () => <HeaderLogo />,
          tabBarIcon: ({ focused }) => tabIcon(focused, 'time', 'time-outline'),
        }}
      />
      <Tabs.Screen
        name="pharmacy"
        options={{
          title:    'Pharmacy',
          href:     isStaff ? undefined : null,
          headerTitle: () => <HeaderLogo />,
          tabBarIcon: ({ focused }) => tabIcon(focused, 'medkit', 'medkit-outline'),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title:    'Profile',
          headerTitle: () => <HeaderLogo />,
          tabBarIcon: ({ focused }) => tabIcon(focused, 'person', 'person-outline'),
        }}
      />
      {/* Hidden tabs */}
      <Tabs.Screen name="map"          options={{ href: null }} />
      <Tabs.Screen name="reservations" options={{ href: null }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  headerLogoWrap: {
    height:         40,
    justifyContent: 'center',
    alignItems:     'center',
  },
  headerLogo: {
    width:  140,
    height: 40,
  },
});
