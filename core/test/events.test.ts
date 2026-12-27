import assert from 'node:assert/strict';
import { test } from 'node:test';
import { reduceEvents } from '../src/index.ts';
import type { TripEvent } from '../src/index.ts';

const rename = (id: string, name: string, basedOn: string | null, seq: number): TripEvent => ({
  id, tripId: 't', entityId: 'p', entity: 'person', basedOn, author: 'x', at: 100 - seq, seq,
  data: { id: 'p', tripId: 't', name },
});

test('concurrent edits converge on the server order and are flagged', () => {
  const events = [rename('1', 'first', null, 1), rename('2', 'mine', '1', 2), rename('3', 'theirs', '1', 3)];
  const state = reduceEvents(events);
  assert.deepEqual(state, reduceEvents([...events].reverse()));
  assert.equal(state.people[0]?.name, 'theirs');
  assert.deepEqual(state.conflicts, ['p']);
  assert.deepEqual(reduceEvents([...events, rename('4', 'theirs, again offline', '3', 4)]).conflicts, ['p']);
  assert.deepEqual(reduceEvents([...events, { ...rename('4', 'agreed', '3', 4), seenConflict: true }]).conflicts, []);
});
