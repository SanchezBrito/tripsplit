import 'react-native-url-polyfill/auto';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

import type { Database } from './database.types';
import { supabaseConfig } from './env';

export type AppSupabaseClient = SupabaseClient<Database>;

/**
 * The single Supabase client of the app, or null in demo mode (no keys in `.env`).
 * The session (access + refresh token) is kept in AsyncStorage so the user stays
 * signed in after closing the app.
 */
export const supabase: AppSupabaseClient | null = supabaseConfig
  ? createClient<Database>(supabaseConfig.url, supabaseConfig.publishableKey, {
      auth: {
        storage: AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        // Native apps don't receive the session in a URL like a website does.
        detectSessionInUrl: false,
      },
    })
  : null;

export const isDemoMode = supabase === null;

// Refresh the token only while the app is in the foreground (saves battery,
// avoids failed refreshes in the background). The browser handles this on web.
if (supabase && Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') void supabase.auth.startAutoRefresh();
    else void supabase.auth.stopAutoRefresh();
  });
}
