import React from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import * as Linking from 'expo-linking';
import { Feather } from '@expo/vector-icons';
import { DarkTheme, NavigationContainer, type LinkingOptions } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuth } from '../auth/AuthContext';
import AuthSheetScreen from '../screens/AuthSheetScreen';
import LoginScreen from '../screens/LoginScreen';
import ProfileScreen from '../screens/ProfileScreen';
import ProgrammeDetailScreen from '../screens/ProgrammeDetailScreen';
import ProgrammesScreen from '../screens/ProgrammesScreen';
import VerifyCertificateScreen from '../screens/VerifyCertificateScreen';
import VerifyScreen from '../screens/VerifyScreen';
import WelcomeScreen from '../screens/WelcomeScreen';
import { colors } from '../theme';
import type { AppTabParamList, AuthStackParamList, ProgrammesStackParamList } from './types';

const AuthStack = createNativeStackNavigator<AuthStackParamList>();
const AppTabs = createBottomTabNavigator<AppTabParamList>();
const ProgrammesStack = createNativeStackNavigator<ProgrammesStackParamList>();

// Deep links (see DEEP_LINKS.md):
//   evacademy://welcome        -> Welcome
//   evacademy://login          -> Login        evacademy://login/signup -> Sign up
//   evacademy://home           -> Programmes tab (signed in)
//   evacademy://programmes     -> Programmes tab (signed in)
//   evacademy://verify         -> Verify certificate tab (signed in)
// The same paths work after <your website>/app/ once EXPO_PUBLIC_SITE_URL is set
// and the domain is verified (universal links / Android app links).
const SITE_URL = (process.env.EXPO_PUBLIC_SITE_URL || '').replace(/\/+$/, '');

const linking: LinkingOptions<any> = {
  prefixes: [Linking.createURL('/'), 'evacademy://', ...(SITE_URL ? [`${SITE_URL}/app`] : [])],
  config: {
    screens: {
      Welcome: 'welcome',
      Login: {
        path: 'login/:mode?',
        parse: { mode: (value: string) => (value === 'signup' ? 'signup' : 'login') },
      },
      Programmes: {
        screens: {
          ProgrammeList: 'programmes',
        },
      },
      VerifyCertificate: 'verify',
      Profile: 'profile',
      Home: 'home',
    },
  },
};

const theme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: colors.bg,
    card: colors.surface,
    primary: colors.primary,
    border: colors.border,
    text: colors.text,
  },
};

function ProgrammesNavigator() {
  return (
    <ProgrammesStack.Navigator screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
      <ProgrammesStack.Screen name="ProgrammeList" component={ProgrammesScreen} />
      <ProgrammesStack.Screen name="ProgrammeDetail" component={ProgrammeDetailScreen} />
    </ProgrammesStack.Navigator>
  );
}

function TabIcon({ name, color, size }: { name: React.ComponentProps<typeof Feather>['name']; color: string; size: number }) {
  return <Feather name={name} size={size} color={color} />;
}

function SignedInTabs() {
  return (
    <AppTabs.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: styles.tabBar,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelStyle: styles.tabLabel,
      }}
    >
      <AppTabs.Screen
        name="Programmes"
        component={ProgrammesNavigator}
        options={{
          tabBarLabel: 'Programmes',
          tabBarIcon: ({ color, size }) => <TabIcon name="book-open" color={color} size={size} />,
        }}
      />
      <AppTabs.Screen
        name="VerifyCertificate"
        component={VerifyCertificateScreen}
        options={{
          tabBarLabel: 'Verify',
          tabBarIcon: ({ color, size }) => <TabIcon name="award" color={color} size={size} />,
        }}
      />
      <AppTabs.Screen
        name="Profile"
        component={ProfileScreen}
        options={{
          tabBarLabel: 'Profile',
          tabBarIcon: ({ color, size }) => <TabIcon name="user" color={color} size={size} />,
        }}
      />
      <AppTabs.Screen
        name="Home"
        component={ProgrammesNavigator}
        options={{
          tabBarButton: () => null,
          tabBarItemStyle: { display: 'none' },
        }}
        listeners={({ navigation }) => ({
          tabPress: (e) => {
            e.preventDefault();
            navigation.navigate('Programmes');
          },
        })}
      />
    </AppTabs.Navigator>
  );
}

export function RootNavigator() {
  const { token, loading } = useAuth();

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  return (
    <NavigationContainer theme={theme} linking={linking}>
      {token ? (
        <SignedInTabs />
      ) : (
        <AuthStack.Navigator screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
          <AuthStack.Screen name="Welcome" component={WelcomeScreen} />
          <AuthStack.Screen
            name="AuthSheet"
            component={AuthSheetScreen}
            options={{ presentation: 'transparentModal', animation: 'fade', contentStyle: { backgroundColor: 'transparent' } }}
          />
          <AuthStack.Screen name="Login" component={LoginScreen} options={{ animation: 'slide_from_right' }} />
          <AuthStack.Screen name="Verify" component={VerifyScreen} options={{ animation: 'slide_from_right' }} />
        </AuthStack.Navigator>
      )}
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: colors.surface,
    borderTopColor: colors.border,
    borderTopWidth: 1,
    height: 64,
    paddingTop: 8,
    paddingBottom: 10,
  },
  tabLabel: { fontSize: 11, fontWeight: '600' },
});
