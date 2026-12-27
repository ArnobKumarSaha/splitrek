import type { Id, Trip } from '@splitrek/core';
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';

import { IconBadge, Txt } from '@/components/ui';
import { entryIcon } from '@/lib/icons';
import { space, useTheme } from '@/theme';

import { dayText } from './date';
import { lineDetail } from './statement';
import type { StatementLine } from './statement';
import { effectText, entryTitle, money, netColor, netText } from './wording';

interface StatementRowProps {
  trip: Trip;
  line: StatementLine;
  nameOf: (id: Id) => string;
}

export function StatementRow({ trip, line, nameOf }: StatementRowProps) {
  const theme = useTheme();
  const { entry, effect, balance, held } = line;
  const title = entryTitle(entry);
  const date = dayText(entry.date);
  const detail = lineDetail(line, trip, nameOf);
  const holding = held === 0 ? '' : `, holding ${money(held, trip.currency)}`;
  const total = `Total so far: ${netText(balance, trip.currency)}${holding}`;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[title, date, effectText(effect, trip.currency), detail, total].filter(Boolean).join(', ')}
      onPress={() => router.push(`/trip/${trip.id}/entry/${entry.id}`)}
      style={({ pressed }) => ({
        flexDirection: 'row',
        gap: space.md,
        paddingVertical: space.md,
        borderTopWidth: 1,
        borderTopColor: theme.border,
        opacity: pressed ? 0.6 : 1,
      })}>
      <IconBadge name={entryIcon(entry)} />
      <View style={{ flex: 1, gap: 2 }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: space.md }}>
          <View style={{ flexGrow: 1, flexShrink: 1, flexBasis: 100 }}>
            <Txt lines={3}>{title}</Txt>
          </View>
          <Txt bold color={netColor(effect)}>
            {effectText(effect, trip.currency)}
          </Txt>
        </View>
        <Txt variant="small" color="muted">
          {date}
        </Txt>
        {detail ? <Txt variant="small">{detail}</Txt> : null}
        <Txt variant="small" color="muted">
          {total}
        </Txt>
      </View>
    </Pressable>
  );
}
