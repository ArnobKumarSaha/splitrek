import { reduceEvents } from '@splitrek/core';
import type { Id, Trip } from '@splitrek/core';

import { getEvents, saveTrip } from '@/store/tripStore';

/** Edits the stored trip, not a rendered copy that may be old after a slow request. */
export async function updateTrip(tripId: Id, change: (trip: Trip) => Trip): Promise<void> {
  const { trip } = reduceEvents(getEvents(tripId));
  if (!trip) throw new Error('This trip is no longer on this device.');
  await saveTrip(change(trip));
}
