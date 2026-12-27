import { useState } from 'react';
import { Modal, Pressable, View } from 'react-native';

import { Button, Icon, IconButton, Txt } from '@/components/ui';
import type { IconName } from '@/lib/icons';
import { saveThemePreference, themePreferences, useThemePreference } from '@/store/themeStore';
import type { ThemePreference } from '@/store/themeStore';
import { radius, space, useTheme } from '@/theme';

import { ErrorText } from './ErrorText';
import { useAction } from './useAction';

const options: Record<ThemePreference, { label: string; hint?: string; icon: IconName }> = {
  dark: { label: 'Dark', icon: 'moon' },
  light: { label: 'Light', icon: 'sunny' },
  system: { label: 'System', hint: 'Same as your phone', icon: 'phone-portrait-outline' },
};

export function AppearanceButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <IconButton icon="contrast" label="Appearance" onPress={() => setOpen(true)} />
      <Modal
        visible={open}
        transparent
        animationType="fade"
        statusBarTranslucent
        navigationBarTranslucent
        onRequestClose={() => setOpen(false)}>
        <AppearanceDialog onClose={() => setOpen(false)} />
      </Modal>
    </>
  );
}

function AppearanceDialog({ onClose }: { onClose: () => void }) {
  const theme = useTheme();
  const preference = useThemePreference();
  const { busy, error, run } = useAction();
  const choose = (next: ThemePreference) =>
    run(async () => {
      await saveThemePreference(next);
      onClose();
    });
  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: space.xl }}>
      <Pressable
        accessible={false}
        tabIndex={-1}
        onPress={onClose}
        style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: '#000000B3' }}
      />
      <View
        accessibilityViewIsModal
        style={{
          width: '100%',
          maxWidth: 360,
          gap: space.sm,
          padding: space.lg,
          borderRadius: radius.lg,
          borderWidth: 1,
          borderColor: theme.border,
          backgroundColor: theme.surface,
        }}>
        <Txt variant="heading">Appearance</Txt>
        <View accessibilityRole="radiogroup">
          {themePreferences.map((option) => {
            const { label, hint, icon } = options[option];
            const checked = option === preference;
            return (
              <Pressable
                key={option}
                accessibilityRole="radio"
                accessibilityLabel={label}
                accessibilityState={{ checked, disabled: busy }}
                aria-checked={checked}
                disabled={busy}
                onPress={() => choose(option)}
                style={({ pressed }) => ({
                  minHeight: 52,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: space.md,
                  paddingHorizontal: space.md,
                  borderRadius: radius.md,
                  backgroundColor: checked ? theme.selected : undefined,
                  opacity: pressed ? 0.6 : 1,
                })}>
                <Icon name={icon} color={checked ? 'primary' : 'muted'} />
                <View style={{ flex: 1 }}>
                  <Txt bold={checked}>{label}</Txt>
                  {hint ? (
                    <Txt variant="small" color="muted">
                      {hint}
                    </Txt>
                  ) : null}
                </View>
                {checked ? <Icon name="checkmark" color="primary" /> : null}
              </Pressable>
            );
          })}
        </View>
        <ErrorText message={error} />
        <Button kind="secondary" label="Close" onPress={onClose} />
      </View>
    </View>
  );
}
