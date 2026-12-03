import '@/i18n';

import { Manrope_400Regular, Manrope_500Medium, Manrope_700Bold } from '@expo-google-fonts/manrope';
import { Syne_700Bold, Syne_800ExtraBold, useFonts } from '@expo-google-fonts/syne';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { AuthProvider, useAuth } from '@/features/auth/auth-provider';
// Loads saved preferences (language, currency) as soon as the app starts.
import '@/features/settings/preferences-store';
import { PreferencesSync } from '@/features/settings/preferences-sync';
import { ChatNotifier } from '@/features/chat/chat-notifier';
import { ChatToast } from '@/features/chat/chat-toast';
import { RealtimeSync } from '@/features/trips/realtime-sync';
import { registerOfflineMutations } from '@/features/expenses/use-expenses';
import { OfflineBanner } from '@/features/offline/offline-banner';
import { SessionCacheGuard } from '@/features/offline/session-cache-guard';
import { onboardingSeen } from '@/features/onboarding/onboarding-seen';
import {
  CACHE_MAX_AGE,
  createQueryClient,
  queryPersister,
  shouldSaveQuery,
} from '@/lib/query-client';
import { setupWebViewport } from '@/lib/web-viewport';
import { colors, isLight } from '@/theme';

/** Any screen that crashes shows this instead of a blank page. */
export { ErrorScreen as ErrorBoundary } from '@/components/error-screen';

setupWebViewport(colors.background);

// Keep the splash screen visible until fonts and session are ready, so nothing "jumps".
void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Syne_700Bold,
    Syne_800ExtraBold,
    Manrope_400Regular,
    Manrope_500Medium,
    Manrope_700Bold,
  });
  // One QueryClient for the whole app: it holds the cache of server data, which is also
  // saved on the phone so the app works without connection.
  const [queryClient] = useState(() => {
    const client = createQueryClient();
    registerOfflineMutations(client);
    return client;
  });

  if (!fontsLoaded && fontError === null) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.background }}>
      <PersistQueryClientProvider
        client={queryClient}
        persistOptions={{
          persister: queryPersister,
          maxAge: CACHE_MAX_AGE,
          dehydrateOptions: { shouldDehydrateQuery: shouldSaveQuery },
        }}
      >
        <AuthProvider>
          <StatusBar style={isLight ? 'dark' : 'light'} />
          <PreferencesSync />
          <RealtimeSync />
          <ChatNotifier />
          <RootNavigator />
          <ChatToast />
          <SessionCacheGuard />
          <OfflineBanner />
        </AuthProvider>
      </PersistQueryClientProvider>
    </GestureHandlerRootView>
  );
}

/**
 * Route guards: signed-out users only see sign-in (and, the very first time, the welcome
 * screens); signed-in users never see them.
 * In demo mode (no Supabase keys) everything is open and shows sample data.
 */
function RootNavigator() {
  const { session, isLoading, isDemoMode } = useAuth();
  const seenWelcome = onboardingSeen.useSeen();

  useEffect(() => {
    if (!isLoading) void SplashScreen.hideAsync();
  }, [isLoading]);

  if (isLoading) return null;

  const canUseApp = isDemoMode || session !== null;

  return (
    <Stack
      screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}
    >
      {/*
        Each guard says where to go when it closes. Without it the router picks the first
        open screen by FILE NAME, and "legal" sorts before "sign-in": signed-out visitors
        landed on the privacy policy and its X looped back to it.
      */}
      <Stack.Protected guard={canUseApp} redirectTo={seenWelcome ? '/sign-in' : '/welcome'}>
        <Stack.Screen name="index" />
        <Stack.Screen name="settings" options={{ presentation: 'modal' }} />
        <Stack.Screen name="history" options={{ animation: 'fade' }} />
        <Stack.Screen name="passport" options={{ presentation: 'modal' }} />
        <Stack.Screen name="join" options={{ presentation: 'modal' }} />
        <Stack.Screen name="trips/new" options={{ presentation: 'modal' }} />
        <Stack.Screen name="trips/[id]" />
        <Stack.Screen name="trips/[id]/edit" options={{ presentation: 'modal' }} />
        <Stack.Screen name="trips/[id]/block" options={{ presentation: 'modal' }} />
        <Stack.Screen name="trips/[id]/expense" options={{ presentation: 'modal' }} />
        <Stack.Screen name="trips/[id]/scan" options={{ presentation: 'modal' }} />
        <Stack.Screen name="trips/[id]/chat" />
      </Stack.Protected>
      <Stack.Protected guard={!canUseApp && !seenWelcome} redirectTo={canUseApp ? '/' : '/sign-in'}>
        <Stack.Screen name="welcome" options={{ animation: 'fade' }} />
      </Stack.Protected>
      <Stack.Protected guard={!canUseApp && seenWelcome} redirectTo={canUseApp ? '/' : '/welcome'}>
        <Stack.Screen name="sign-in" options={{ animation: 'fade' }} />
      </Stack.Protected>
      {/* Readable signed in or out (linked from sign-up). */}
      <Stack.Screen name="legal" options={{ presentation: 'modal' }} />
    </Stack>
  );
}
