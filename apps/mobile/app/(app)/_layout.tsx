import React from 'react';
import { Stack, Redirect } from 'expo-router';
import { useTheme } from '../../src/theme';
import { useAuth } from '../../src/hooks/useAuth';
import { ActivityIndicator, AppState, View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as LocalAuthentication from 'expo-local-authentication';
import { Lock } from 'lucide-react-native';
import { signOut } from '../../src/services/auth';
import { useLocationStore } from '../../src/store/location.store';
import { queryClient } from '../_layout';

const BIOMETRIC_STORAGE_KEY = '@agrisence/biometric_lock';

export default function AppLayout() {
  const { user, isLoading } = useAuth();
  const { colors, typography, reducedMotion } = useTheme();
  const fetchLocation = useLocationStore((state) => state.fetchLocation);
  const prevUidRef = React.useRef<string | null>(null);

  const [isCheckingLock, setIsCheckingLock] = React.useState(true);
  const [isLocked, setIsLocked] = React.useState(false);
  const [lockError, setLockError] = React.useState<string | null>(null);
  const appStateRef = React.useRef(AppState.currentState);
  const isAuthenticatingRef = React.useRef(false);
  const lastAuthCompletedAtRef = React.useRef(0);

  const promptUnlock = React.useCallback(async () => {
    if (isAuthenticatingRef.current) return;
    isAuthenticatingRef.current = true;
    setLockError(null);
    try {
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Unlock AgriSence',
        cancelLabel: 'Cancel',
        disableDeviceFallback: false,
      });
      lastAuthCompletedAtRef.current = Date.now();
      if (result.success) {
        setIsLocked(false);
        setLockError(null);
      } else {
        setIsLocked(true);
        setLockError('Authentication is required to access AgriSence.');
      }
    } catch {
      lastAuthCompletedAtRef.current = Date.now();
      setIsLocked(true);
      setLockError('Biometric authentication failed. Please try again.');
    } finally {
      isAuthenticatingRef.current = false;
    }
  }, []);

  const checkPersistedLock = React.useCallback(async () => {
    try {
      const enabled = await AsyncStorage.getItem(BIOMETRIC_STORAGE_KEY);
      if (enabled === 'true') {
        setIsLocked(true);
        setIsCheckingLock(false);
        await promptUnlock();
      } else {
        setIsLocked(false);
        setIsCheckingLock(false);
      }
    } catch {
      setIsLocked(true);
      setIsCheckingLock(false);
      setLockError('Unable to verify App Lock state. Please unlock to continue.');
    }
  }, [promptUnlock]);

  React.useEffect(() => {
    const uid = user?.uid ?? null;
    if (prevUidRef.current && prevUidRef.current !== uid) {
      queryClient.clear();
    }
    prevUidRef.current = uid;
    if (user) {
      fetchLocation();
      Promise.resolve().then(() => checkPersistedLock());
    } else {
      Promise.resolve().then(() => {
        setIsLocked(false);
        setIsCheckingLock(false);
      });
    }
  }, [user, fetchLocation, checkPersistedLock]);

  React.useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState) => {
      const prevState = appStateRef.current;
      appStateRef.current = nextState;
      if (!user) return;
      if (prevState === 'background' && nextState === 'active') {
        // Ignore the synthetic resume immediately following our own biometric dialog
        if (isAuthenticatingRef.current || Date.now() - lastAuthCompletedAtRef.current < 1500) {
          return;
        }
        checkPersistedLock();
      }
    });
    return () => sub.remove();
  }, [user, checkPersistedLock]);

  // Redirect to Auth if not logged in
  if (isLoading || (user && isCheckingLock)) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!user) {
    return <Redirect href="/(auth)" />;
  }

  if (isLocked) {
    return (
      <View style={[styles.centered, styles.lockScreen, { backgroundColor: colors.background }]}>
        <View style={[styles.lockIconCircle, { backgroundColor: `${colors.primary}18` }]}>
          <Lock size={32} color={colors.primary} />
        </View>
        <Text style={[styles.lockTitle, { color: colors.foreground, fontFamily: typography.fontFamily.sansBold }]}>
          AgriSence Locked
        </Text>
        <Text style={[styles.lockSubtitle, { color: colors.mutedForeground, fontFamily: typography.fontFamily.sans }]}>
          {lockError || 'Authenticate to access your farm data.'}
        </Text>
        <TouchableOpacity
          onPress={promptUnlock}
          activeOpacity={0.85}
          style={[styles.unlockBtn, { backgroundColor: colors.primary }]}
        >
          <Text style={[styles.unlockBtnText, { color: colors.primaryForeground, fontFamily: typography.fontFamily.sansSemiBold }]}>
            Unlock with Biometrics
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => signOut()}
          activeOpacity={0.75}
          style={styles.signOutBtn}
        >
          <Text style={[styles.signOutText, { color: colors.destructive, fontFamily: typography.fontFamily.sansMedium }]}>
            Sign Out
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        gestureEnabled: true,
        fullScreenGestureEnabled: true,
        animation: reducedMotion ? 'fade' : 'slide_from_right',
        animationDuration: reducedMotion ? 120 : 240,
        contentStyle: {
          backgroundColor: colors.background,
        },
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="chatbot" options={{ presentation: 'card', headerShown: false }} />
      <Stack.Screen name="disease-check" options={{ presentation: 'card', headerShown: false }} />
      <Stack.Screen name="soil-advisor" options={{ presentation: 'card', headerShown: false }} />
      <Stack.Screen name="schemes" options={{ presentation: 'card', headerShown: false }} />
      <Stack.Screen name="fertilizer-finder" options={{ presentation: 'card', headerShown: false }} />
      <Stack.Screen name="loan-assistant" options={{ presentation: 'card', headerShown: false }} />
      <Stack.Screen name="satellite-health" options={{ presentation: 'card', headerShown: false }} />
      <Stack.Screen name="medicinal-plants" options={{ presentation: 'card', headerShown: false }} />
      <Stack.Screen name="weather" options={{ presentation: 'card', headerShown: false }} />
      <Stack.Screen name="market" options={{ presentation: 'card', headerShown: false }} />
      <Stack.Screen name="market-matchmaking" options={{ presentation: 'card', headerShown: false }} />
      <Stack.Screen name="land-records" options={{ presentation: 'card', headerShown: false }} />
      <Stack.Screen name="voice" options={{ presentation: 'card', headerShown: false }} />
      <Stack.Screen name="live-advisor" options={{ presentation: 'card', headerShown: false }} />
      <Stack.Screen name="crops" options={{ presentation: 'card', headerShown: false }} />
      <Stack.Screen name="expenses" options={{ presentation: 'card', headerShown: false }} />
      <Stack.Screen name="harvest" options={{ presentation: 'card', headerShown: false }} />
      <Stack.Screen name="analytics" options={{ presentation: 'card', headerShown: false }} />
      <Stack.Screen name="field-mapping" options={{ presentation: 'card', headerShown: false }} />
      <Stack.Screen
        name="design-system"
        options={{
          presentation: 'modal',
          animation: reducedMotion ? 'fade' : 'slide_from_bottom',
          headerShown: false,
        }}
      />
    </Stack>
  );
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  lockScreen: {
    paddingHorizontal: 28,
  },
  lockIconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  lockTitle: {
    fontSize: 22,
    marginBottom: 8,
  },
  lockSubtitle: {
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 24,
  },
  unlockBtn: {
    paddingVertical: 14,
    paddingHorizontal: 28,
    borderRadius: 12,
  },
  unlockBtnText: {
    fontSize: 15,
  },
  signOutBtn: {
    marginTop: 18,
    padding: 8,
  },
  signOutText: {
    fontSize: 14,
  },
});

