import type { Id, Trip } from '@splitrek/core';
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';

import { Txt } from '@/components/ui';
import { space, useTheme } from '@/theme';

import type { StatementLine } from './statement';
import { entryTitle, kindName, money, netText } from './wording';

interface StatementRowProps {
  trip: Trip;
  line: StatementLine;
}

const openEntry = (tripId: Id, entryId: Id) => router.push(`/trip/${tripId}/entry/${entryId}`);

export function StatementRow({ trip, line: { entry, put, received, balance } }: StatementRowProps) {
  const theme = useTheme();
  const facts = [
    { label: 'Put in', value: money(put, trip.currency) },
    { label: 'Received', value: money(received, trip.currency) },
    { label: 'Running total', value: netText(balance, trip.currency) },
  ];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[entryTitle(entry), entry.date, ...facts.map((fact) => `${fact.label} ${fact.value}`)].join(', ')}
      onPress={() => openEntry(trip.id, entry.id)}
      style={({ pressed }) => ({
        paddingVertical: space.md,
        gap: space.xs,
        borderTopWidth: 1,
        borderTopColor: theme.border,
        opacity: pressed ? 0.6 : 1,
      })}>
      <Txt bold>{entryTitle(entry)}</Txt>
      <Txt variant="small" color="muted">
        {`${entry.date} · ${kindName(entry)}`}
      </Txt>
      {facts.map((fact) => (
        <View key={fact.label} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space.md }}>
          <Txt variant="small" color="muted">
            {fact.label}
          </Txt>
          <Txt variant="small">{fact.value}</Txt>
        </View>
      ))}
    </Pressable>
  );
}
