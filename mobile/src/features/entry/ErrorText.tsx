import { View } from 'react-native';

import { Icon, Txt } from '@/components/ui';
import { space } from '@/theme';

export function ErrorText({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <View
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
      <Icon name="alert-circle" size={18} color="negative" />
      <View style={{ flexShrink: 1 }}>
        <Txt variant="small" color="negative">
          {message}
        </Txt>
      </View>
    </View>
  );
}
