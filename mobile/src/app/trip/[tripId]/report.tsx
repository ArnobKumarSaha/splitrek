import { computeLedger, computeReport } from '@splitrek/core';
import { Stack, useLocalSearchParams } from 'expo-router';

import { Card, Screen, Txt } from '@/components/ui';
import { ProblemList } from '@/features/balances/ProblemList';
import { TripMissing } from '@/features/balances/TripMissing';
import { money } from '@/features/balances/wording';
import { AmountRow, largestOf } from '@/features/report/AmountRow';
import { CategoryRows } from '@/features/report/CategoryRows';
import { PeopleReport } from '@/features/report/PeopleReport';
import { dateRange, dayLabel } from '@/features/trip/days';
import { EmptyState } from '@/features/trip/EmptyState';
import { count } from '@/features/trip/entryText';
import { useTrip } from '@/store/tripStore';

export default function ReportScreen() {
  const { tripId } = useLocalSearchParams<{ tripId: string }>();
  const state = useTrip(tripId);
  if (!state?.trip) return <TripMissing />;

  const { trip, people, entries } = state;
  const ledger = computeLedger(trip, people, entries);
  const report = computeReport(ledger, entries);
  const largestDay = largestOf(report.days);
  return (
    <Screen>
      <Stack.Screen options={{ title: 'Trip report' }} />
      {report.leftOut.length > 0 ? (
        <ProblemList
          trip={trip}
          entries={entries}
          problems={ledger.problems}
          heading={`${count(report.leftOut.length, 'entry is', 'entries are')} left out`}
        />
      ) : null}
      {report.days.length === 0 ? (
        <EmptyState icon="bar-chart" title="No spending to show yet">
          <Txt color="muted" align="center">
            Expenses that count towards the total will show up here by category, day and person.
          </Txt>
        </EmptyState>
      ) : (
        <>
          <Card>
            <Txt variant="small" color="muted">
              {['Whole trip', dateRange(report.days.map((day) => day.date))].filter(Boolean).join(' · ')}
            </Txt>
            <Txt variant="title">{money(ledger.totalSpent, trip.currency)}</Txt>
          </Card>
          <Card>
            <Txt variant="heading">By category</Txt>
            <CategoryRows categories={report.categories} currency={trip.currency} />
          </Card>
          <Card>
            <Txt variant="heading">By day</Txt>
            {report.days.map(({ date, amount }) => (
              <AmountRow key={date} title={dayLabel(date)} amount={amount} largest={largestDay} currency={trip.currency} />
            ))}
          </Card>
          <PeopleReport totals={report.people} people={people} currency={trip.currency} />
        </>
      )}
    </Screen>
  );
}
