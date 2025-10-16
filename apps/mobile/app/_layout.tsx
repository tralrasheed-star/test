import { useEffect, useState } from 'react';
import { Stack, SplashScreen } from 'expo-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useAuthBootstrap } from '@/hooks/useAuthBootstrap';
import { AuthProvider } from '@/providers/AuthProvider';

SplashScreen.preventAutoHideAsync().catch(() => {
  // ignore if already prevented
});

const queryClient = new QueryClient();

export default function RootLayout() {
  const [ready, setReady] = useState(false);
  const bootstrap = useAuthBootstrap();

  useEffect(() => {
    const prepare = async () => {
      try {
        await bootstrap();
      } finally {
        setReady(true);
        SplashScreen.hideAsync().catch(() => undefined);
      }
    };
    prepare();
  }, [bootstrap]);

  if (!ready) {
    return null;
  }

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(auth)" />
          <Stack.Screen name="(main)" />
        </Stack>
      </AuthProvider>
    </QueryClientProvider>
  );
}
