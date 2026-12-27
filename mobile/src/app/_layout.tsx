import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';

import { Button, Screen, Txt } from '@/components/ui';
import { loadThemePreference } from '@/store/themeStore';
import { loadTrips } from '@/store/tripStore';
import { useIsDark, useTheme } from '@/theme';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const isDark = useIsDark();
  const theme = useTheme();
  const base = isDark ? DarkTheme : DefaultTheme;
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [error, setError] = useState('');

  const load = () =>
    Promise.all([loadThemePreference(), loadTrips()])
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
    <ThemeProvider
      value={{
        ...base,
        colors: { ...base.colors, primary: theme.primary, background: theme.background, card: theme.background, text: theme.text, border: theme.border },
      }}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerBackButtonDisplayMode: 'minimal', headerShadowVisible: false }}>
        <Stack.Screen name="index" options={{ title: 'Splitrek' }} />
      </Stack>
    </ThemeProvider>
  );
}
