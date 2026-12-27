import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';
import { useColorScheme } from 'react-native';

import { Button, Screen, Txt } from '@/components/ui';
import { loadTrips } from '@/store/tripStore';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const isDark = useColorScheme() === 'dark';
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [error, setError] = useState('');

  const load = () =>
    loadTrips()
      .then(() => setStatus('ready'))
      .catch((cause: unknown) => {
        setError(String(cause));
        setStatus('failed');
      })
      .finally(() => SplashScreen.hideAsync());

  useEffect(() => {
    void load();
  }, []);

  if (status === 'loading') return null;
  if (status === 'failed') {
    return (
      <Screen>
        <Txt variant="title">Could not open your trips</Txt>
        <Txt color="muted">{error}</Txt>
        <Button label="Try again" onPress={load} />
      </Screen>
    );
  }
  return (
    <ThemeProvider value={isDark ? DarkTheme : DefaultTheme}>
      <Stack screenOptions={{ headerBackButtonDisplayMode: 'minimal' }}>
        <Stack.Screen name="index" options={{ title: 'Trips' }} />
      </Stack>
    </ThemeProvider>
  );
}
