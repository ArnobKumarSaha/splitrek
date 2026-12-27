import { Pressable } from 'react-native';

import { Txt } from '@/components/ui';

interface TextButtonProps {
  label: string;
  accessibilityLabel?: string;
  onPress: () => void;
  tone?: 'primary' | 'negative';
}

export function TextButton({ label, accessibilityLabel = label, onPress, tone = 'primary' }: TextButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={{ minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' }}>
      <Txt color={tone} bold>
        {label}
      </Txt>
    </Pressable>
  );
}
