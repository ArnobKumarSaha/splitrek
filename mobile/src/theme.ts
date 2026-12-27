import { createContext, use } from 'react';
import { useColorScheme } from 'react-native';

import { useThemePreference } from '@/store/themeStore';

const dark = {
  background: '#000000',
  surface: '#121517',
  raised: '#1D2124',
  border: '#2A2F33',
  text: '#F4F6F7',
  muted: '#9DA7B0',
  primary: '#35D6C3',
  onPrimary: '#00231F',
  selected: '#0D3A35',
  positive: '#5FE095',
  negative: '#FF8C82',
  warning: '#33270A',
  onWarning: '#FFD479',
};

export type Theme = typeof dark;

const light: Theme = {
  background: '#F5F6F8',
  surface: '#FFFFFF',
  raised: '#ECEFF2',
  border: '#DCE1E6',
  text: '#14181C',
  muted: '#59636E',
  primary: '#0B6E69',
  onPrimary: '#FFFFFF',
  selected: '#D6EEEB',
  positive: '#0A7A3D',
  negative: '#B3261E',
  warning: '#FFF1CF',
  onWarning: '#6B4A00',
};

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 } as const;
export const radius = { md: 12, lg: 16, pill: 999 } as const;

/** Fixes the look of everything inside it, whatever the user prefers. */
export const FixedLook = createContext<'dark' | 'light' | undefined>(undefined);

export function useIsDark(): boolean {
  const fixed = use(FixedLook);
  const preference = useThemePreference();
  const system = useColorScheme();
  if (fixed) return fixed === 'dark';
  return preference === 'system' ? system !== 'light' : preference === 'dark';
}

export function useTheme(): Theme {
  return useIsDark() ? dark : light;
}
