import { useCallback } from 'react';
import * as SecureStore from 'expo-secure-store';
import { supabase } from '@/providers/AuthProvider';

const SESSION_KEY = 'supabase.session';

export const useAuthBootstrap = () => {
  return useCallback(async () => {
    const raw = await SecureStore.getItemAsync(SESSION_KEY);
    if (!raw) {
      return;
    }

    try {
      const session = JSON.parse(raw);
      if (session?.access_token && session?.refresh_token) {
        await supabase.auth.setSession({
          access_token: session.access_token,
          refresh_token: session.refresh_token
        });
      }
    } catch (error) {
      console.warn('Failed to hydrate session', error);
      await SecureStore.deleteItemAsync(SESSION_KEY);
    }
  }, []);
};

export const persistSession = async (value: string | null) => {
  if (!value) {
    await SecureStore.deleteItemAsync(SESSION_KEY);
    return;
  }
  await SecureStore.setItemAsync(SESSION_KEY, value);
};
