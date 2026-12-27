import { ActivityIndicator, Pressable, View } from 'react-native';

import { Icon, IconBadge, Txt } from '@/components/ui';
import type { IconName } from '@/lib/icons';
import { radius, space, useTheme } from '@/theme';

import { deliverIcon, deliverVerb } from './deliverFile';

interface ExportOptionProps {
  icon: IconName;
  title: string;
  description: string;
  isBusy: boolean;
  isDisabled: boolean;
  error: string;
  onPress: () => void;
}

export function ExportOption({ icon, title, description, isBusy, isDisabled, error, onPress }: ExportOptionProps) {
  const theme = useTheme();
  return (
    <View style={{ gap: space.sm }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${deliverVerb} ${title}`}
        accessibilityHint={description}
        accessibilityState={{ disabled: isDisabled, busy: isBusy }}
        disabled={isDisabled}
        onPress={onPress}
        style={({ pressed }) => ({
          flexDirection: 'row',
          alignItems: 'center',
          gap: space.md,
          padding: space.lg,
          borderRadius: radius.lg,
          borderWidth: 1,
          borderColor: theme.border,
          backgroundColor: theme.surface,
          opacity: pressed || (isDisabled && !isBusy) ? 0.6 : 1,
        })}>
        <IconBadge name={icon} />
        <View style={{ flex: 1, gap: 2 }}>
          <Txt variant="heading">{title}</Txt>
          <Txt variant="small" color="muted">
            {description}
          </Txt>
        </View>
        {isBusy ? <ActivityIndicator color={theme.primary} /> : <Icon name={deliverIcon} color="primary" />}
      </Pressable>
      {error ? <Txt color="negative">{error}</Txt> : null}
    </View>
  );
}
