import Storage from 'expo-sqlite/kv-store';
import { useSyncExternalStore } from 'react';
import { Appearance, Platform } from 'react-native';

export type ThemePreference = 'dark' | 'light' | 'system';

export const themePreferences: ThemePreference[] = ['dark', 'light', 'system'];

const storageKey = 'theme';
const listeners = new Set<() => void>();
let preference: ThemePreference = 'dark';

function apply(next: ThemePreference): void {
  preference = next;
  // Keeps the keyboard and system dialogs in the app's theme; react-native-web has no such call.
  if (Platform.OS !== 'web') Appearance.setColorScheme(next === 'system' ? 'unspecified' : next);
  listeners.forEach((listener) => listener());
}

export async function loadThemePreference(): Promise<void> {
  const saved = await Storage.getItem(storageKey);
  apply(themePreferences.find((option) => option === saved) ?? 'dark');
}

export async function saveThemePreference(next: ThemePreference): Promise<void> {
  apply(next);
  await Storage.setItem(storageKey, next);
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const useThemePreference = () => useSyncExternalStore(subscribe, () => preference);
