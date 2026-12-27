import { View } from 'react-native';

import { Txt } from '@/components/ui';

export function ErrorText({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <View accessibilityRole="alert" accessibilityLiveRegion="polite">
      <Txt variant="small" color="negative">
        {message}
      </Txt>
    </View>
  );
}
