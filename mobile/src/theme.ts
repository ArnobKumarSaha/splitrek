import { useColorScheme } from 'react-native';

const light = {
  background: '#F6F7F9',
  surface: '#FFFFFF',
  border: '#DDE1E6',
  text: '#15191E',
  muted: '#5B6470',
  primary: '#0B6E69',
  onPrimary: '#FFFFFF',
  selected: '#D9EFED',
  positive: '#0A7A3D',
  negative: '#B3261E',
  warning: '#FFF3D6',
};

export type Theme = typeof light;

const dark: Theme = {
  background: '#101316',
  surface: '#1A1E23',
  border: '#313840',
  text: '#F1F3F5',
  muted: '#A5AFBA',
  primary: '#5CC9C2',
  onPrimary: '#06302E',
  selected: '#1D4845',
  positive: '#6FD79A',
  negative: '#FF9A92',
  warning: '#4A3A12',
};

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 } as const;

export function useTheme(): Theme {
  return useColorScheme() === 'dark' ? dark : light;
}
