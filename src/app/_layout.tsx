import '@/i18n';

import { Manrope_400Regular, Manrope_500Medium, Manrope_700Bold } from '@expo-google-fonts/manrope';
import { Syne_700Bold, Syne_800ExtraBold, useFonts } from '@expo-google-fonts/syne';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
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
  // One QueryClient for the whole app: it holds the cache of server data.
  const [queryClient] = useState(() => new QueryClient());

  if (!fontsLoaded && fontError === null) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.background }}>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <StatusBar style={isLight ? 'dark' : 'light'} />
          <PreferencesSync />
          <RealtimeSync />
          <ChatNotifier />
          <RootNavigator />
          <ChatToast />
        </AuthProvider>
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}

/**
 * Route guards: signed-out users only see sign-in; signed-in users never see it.
 * In demo mode (no Supabase keys) everything is open and shows sample data.
 */
function RootNavigator() {
  const { session, isLoading, isDemoMode } = useAuth();

  useEffect(() => {
    if (!isLoading) void SplashScreen.hideAsync();
  }, [isLoading]);

  if (isLoading) return null;

  const canUseApp = isDemoMode || session !== null;

  return (
    <Stack
      screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}
    >
      <Stack.Protected guard={canUseApp}>
        <Stack.Screen name="index" />
        <Stack.Screen name="settings" options={{ presentation: 'modal' }} />
        <Stack.Screen name="history" options={{ animation: 'fade' }} />
        <Stack.Screen name="join" options={{ presentation: 'modal' }} />
        <Stack.Screen name="trips/new" options={{ presentation: 'modal' }} />
        <Stack.Screen name="trips/[id]" />
        <Stack.Screen name="trips/[id]/edit" options={{ presentation: 'modal' }} />
        <Stack.Screen name="trips/[id]/block" options={{ presentation: 'modal' }} />
        <Stack.Screen name="trips/[id]/expense" options={{ presentation: 'modal' }} />
        <Stack.Screen name="trips/[id]/scan" options={{ presentation: 'modal' }} />
        <Stack.Screen name="trips/[id]/chat" />
      </Stack.Protected>
      <Stack.Protected guard={!canUseApp}>
        <Stack.Screen name="sign-in" />
      </Stack.Protected>
    </Stack>
  );
}
