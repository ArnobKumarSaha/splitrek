import type { Currency } from '@splitrek/core';
import { Pressable, View } from 'react-native';

import { Icon, Txt } from '@/components/ui';
import { cashHint, isShort } from '@/features/cash/cash';
import type { CashView } from '@/features/cash/cash';
import type { IconName } from '@/lib/icons';
import { radius, space, useTheme } from '@/theme';

interface SourceChoiceProps {
  /** Such as "Paid with". */
  label: string;
  name: string;
  currency: Currency;
  view: CashView;
  isGroupCash: boolean;
  otherLabel?: string;
  /** What the current choice means, when that is not obvious. */
  meaning?: string;
  onChange: (isGroupCash: boolean) => void;
}

export function SourceChoice(props: SourceChoiceProps) {
  const { label, name, currency, view, isGroupCash, otherLabel = 'Own money', meaning, onChange } = props;
  const isWarning = isGroupCash && isShort(view);
  const hint = cashHint(name, currency, view, isGroupCash);
  return (
    <View style={{ gap: space.sm }}>
      <Txt variant="small" color="muted">
        {label}
      </Txt>
      <View accessibilityRole="radiogroup" accessibilityLabel={`${label}, ${name}`} style={{ flexDirection: 'row', gap: space.sm }}>
        <Option icon="wallet" label="Group cash" isSelected={isGroupCash} onPress={() => onChange(true)} />
        <Option icon="person" label={otherLabel} isSelected={!isGroupCash} onPress={() => onChange(false)} />
      </View>
      {meaning ? <Txt variant="small">{meaning}</Txt> : null}
      <View accessibilityLiveRegion="polite" style={{ flexDirection: 'row', gap: space.xs }}>
        {isWarning ? <Icon name="warning" size={18} color="onWarning" /> : null}
        <View style={{ flex: 1 }}>
          <Txt variant="small" color={isWarning ? 'onWarning' : 'muted'}>
            {hint}
          </Txt>
        </View>
      </View>
    </View>
  );
}

interface OptionProps {
  icon: IconName;
  label: string;
  isSelected: boolean;
  onPress: () => void;
}

function Option({ icon, label, isSelected, onPress }: OptionProps) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={label}
      aria-checked={isSelected}
      onPress={onPress}
      style={({ pressed }) => ({
        flex: 1,
        minHeight: 44,
        paddingHorizontal: space.sm,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: space.sm,
        borderWidth: 1.5,
        borderRadius: radius.md,
        borderColor: isSelected ? theme.primary : theme.border,
        backgroundColor: isSelected ? theme.selected : theme.surface,
        opacity: pressed ? 0.75 : 1,
      })}>
      <Icon name={isSelected ? 'checkmark-circle' : icon} size={18} color={isSelected ? 'primary' : 'muted'} />
      <View style={{ flexShrink: 1 }}>
        <Txt bold={isSelected}>{label}</Txt>
      </View>
    </Pressable>
  );
}
