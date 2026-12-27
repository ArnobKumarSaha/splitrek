import { Pressable, View } from 'react-native';

import type { IconName } from '@/lib/icons';
import { radius, space, useTheme } from '@/theme';

import { Icon, Txt } from './ui';

interface Action {
  icon: IconName;
  label: string;
  spokenLabel?: string;
  onPress: () => void;
}

/** Longer labels get more width, so four fit side by side on a small phone. */
export function ActionTiles({ actions }: { actions: Action[] }) {
  const theme = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: space.sm }}>
      {actions.map(({ icon, label, spokenLabel = label, onPress }) => (
        <Pressable
          key={label}
          accessibilityRole="button"
          accessibilityLabel={spokenLabel}
          onPress={onPress}
          style={({ pressed }) => ({
            flexGrow: 1,
            flexShrink: 1,
            minHeight: 52,
            padding: space.xs,
            gap: 2,
            borderRadius: radius.md,
            backgroundColor: theme.raised,
            alignItems: 'center',
            justifyContent: 'center',
            opacity: pressed ? 0.7 : 1,
          })}>
          <Icon name={icon} size={18} color="primary" />
          <Txt variant="small" bold align="center" lines={2}>
            {label}
          </Txt>
        </Pressable>
      ))}
    </View>
  );
}
