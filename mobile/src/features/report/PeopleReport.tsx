import type { Currency, Id, Person, PersonTotal } from '@splitrek/core';
import { useState } from 'react';
import { View } from 'react-native';

import { Avatar, Card, Txt } from '@/components/ui';
import { nameLookup } from '@/features/balances/wording';
import { space } from '@/theme';

import { AmountRow, largestOf } from './AmountRow';
import { CategoryRows } from './CategoryRows';

interface PeopleReportProps {
  totals: PersonTotal[];
  people: Person[];
  currency: Currency;
}

export function PeopleReport({ totals, people, currency }: PeopleReportProps) {
  const [openId, setOpenId] = useState<Id>();
  const largest = largestOf(totals);
  const nameOf = nameLookup(people);
  return (
    <Card>
      <Txt variant="heading">By person</Txt>
      <Txt variant="small" color="muted">
        Each person’s share of the costs, whoever paid. Tap a person to see their categories.
      </Txt>
      {totals.map(({ personId, amount, categories }) => {
        const isOpen = personId === openId;
        const name = nameOf(personId);
        return (
          <View key={personId} style={{ gap: space.md }}>
            <AmountRow
              title={name}
              amount={amount}
              largest={largest}
              currency={currency}
              left={<Avatar id={personId} name={name} size={42} />}
              isOpen={isOpen}
              onPress={categories.length > 0 ? () => setOpenId(isOpen ? undefined : personId) : undefined}
            />
            {isOpen ? (
              <View style={{ gap: space.md, paddingLeft: space.xl }}>
                <CategoryRows categories={categories} currency={currency} />
              </View>
            ) : null}
          </View>
        );
      })}
    </Card>
  );
}
