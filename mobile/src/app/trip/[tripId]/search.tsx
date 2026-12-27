import { computeLedger, deletedEntries, filterEntries } from '@splitrek/core';
import type { EntryFilter } from '@splitrek/core';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Button, Field, IconButton, Screen, Txt } from '@/components/ui';
import { Filters } from '@/features/search/Filters';
import { ResultSummary } from '@/features/search/ResultSummary';
import { EmptyState } from '@/features/trip/EmptyState';
import { EntryList } from '@/features/trip/EntryList';
import { count } from '@/features/trip/entryText';
import { TripNotFound } from '@/features/trip/TripNotFound';
import { useEvents, useTrip } from '@/store/tripStore';

export default function SearchScreen() {
  const { tripId } = useLocalSearchParams<{ tripId: string }>();
  const state = useTrip(tripId);
  const deletedCount = deletedEntries(useEvents(tripId)).length;
  const [filter, setFilter] = useState<EntryFilter>({});
  if (!state?.trip) return <TripNotFound />;

  const { trip, people, entries } = state;
  const { shares } = computeLedger(trip, people, entries);
  const found = filterEntries(entries, people, filter);
  return (
    <Screen>
      <Stack.Screen options={{ title: 'Search' }} />
      {entries.length > 0 ? (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
            <Field
              label="Title, note, category or name"
              placeholder="e.g. dinner"
              value={filter.text ?? ''}
              onChangeText={(text) => setFilter({ ...filter, text })}
              autoCorrect={false}
              autoCapitalize="none"
              returnKeyType="search"
            />
            {filter.text ? (
              <IconButton icon="close-circle" label="Clear text" color="muted" onPress={() => setFilter({ ...filter, text: '' })} />
            ) : null}
          </View>
          <Filters people={people} entries={entries} filter={filter} onChange={setFilter} />
        </>
      ) : null}
      {deletedCount > 0 ? (
        <Button
          kind="secondary"
          icon="trash-outline"
          label={count(deletedCount, 'deleted entry', 'deleted entries')}
          onPress={() => router.push({ pathname: '/trip/[tripId]/deleted', params: { tripId } })}
        />
      ) : null}
      {found.length > 0 ? (
        <>
          <ResultSummary trip={trip} found={found} shares={shares} hasPeopleFilter={Boolean(filter.people?.length)} />
          <EntryList trip={trip} people={people} entries={found} shares={shares} />
        </>
      ) : (
        <EmptyState icon="search" title={entries.length > 0 ? 'Nothing found' : 'No entries yet'}>
          {entries.length > 0 ? (
            <Button kind="secondary" label="Show all entries" onPress={() => setFilter({})} />
          ) : (
            <Txt color="muted" align="center">
              Entries you add to the trip can be searched here.
            </Txt>
          )}
        </EmptyState>
      )}
    </Screen>
  );
}
