import type { Person } from '@splitrek/core';
import { View } from 'react-native';

import { Avatar, Txt } from '@/components/ui';
import { space, useTheme } from '@/theme';

const maxShown = 5;

export function AvatarStack({ people }: { people: Person[] }) {
  const theme = useTheme();
  const shown = people.length > maxShown ? people.slice(0, maxShown - 1) : people;
  const hidden = people.length - shown.length;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      {shown.map((person, index) => (
        <View
          key={person.id}
          style={{ marginLeft: index === 0 ? -2 : -10, borderWidth: 2, borderColor: theme.surface, borderRadius: 18 }}>
          <Avatar id={person.id} name={person.name} />
        </View>
      ))}
      {hidden > 0 ? (
        <View style={{ marginLeft: space.xs }}>
          <Txt variant="small" color="muted" bold>
            +{hidden}
          </Txt>
        </View>
      ) : null}
    </View>
  );
}
