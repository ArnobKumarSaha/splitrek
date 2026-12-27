import { View } from 'react-native';

import { Icon, Txt } from '@/components/ui';
import { space } from '@/theme';

import { count } from './entryText';

export function UncountedNote({ uncounted }: { uncounted: number }) {
  if (uncounted === 0) return null;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
      <Icon name="warning" size={16} color="onWarning" />
      <View style={{ flex: 1 }}>
        <Txt variant="small" color="onWarning">
          {count(uncounted, 'entry is', 'entries are')} not counted yet
        </Txt>
      </View>
    </View>
  );
}
