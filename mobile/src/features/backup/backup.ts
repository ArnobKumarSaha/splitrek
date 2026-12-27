import { computeLedger, mergeDownloaded, reduceEvents } from '@splitrek/core';
import type { Id, Trip, TripEvent, TripState } from '@splitrek/core';

import {
  asId,
  asList,
  asRecord,
  BackupError,
  checkBoolean,
  checkCurrency,
  checkDate,
  checkId,
  checkInteger,
  checkList,
  checkMap,
  checkOptional,
  checkRate,
  checkText,
  checkTime,
  fail,
  failUnknown,
} from './shape.ts';

export { BackupError, DamagedError } from './shape.ts';

const backupFormat = 'splitrek-backup';
const backupVersion = 1;

export interface ParsedBackup {
  tripId: Id;
  trip: Trip;
  state: TripState;
  events: TripEvent[];
}

export const toBackup = (events: TripEvent[]) =>
  JSON.stringify({ format: backupFormat, version: backupVersion, events });

function checkRates(value: unknown, path: string): void {
  checkMap(value, path, checkCurrency, checkRate);
}

function checkTrip(value: unknown, path: string): void {
  const trip = asRecord(value, path);
  checkText(trip.name, `${path}.name`);
  checkCurrency(trip.currency, `${path}.currency`);
  checkCurrency(trip.settlementCurrency, `${path}.settlementCurrency`);
  checkRates(trip.manualRates, `${path}.manualRates`);
  checkRates(trip.marketRates, `${path}.marketRates`);
}

function checkPayment(value: unknown, path: string): void {
  const payment = asRecord(value, path);
  checkId(payment.personId, `${path}.personId`);
  checkInteger(payment.amount, `${path}.amount`);
  checkCurrency(payment.currency, `${path}.currency`);
  checkOptional(payment.isGroupCash, `${path}.isGroupCash`, checkBoolean);
}

function checkHolder(value: unknown, path: string): void {
  const holder = asRecord(value, path);
  checkId(holder.personId, `${path}.personId`);
  checkInteger(holder.amount, `${path}.amount`);
}

function checkGiven(value: unknown, path: string): void {
  const given = asRecord(value, path);
  checkInteger(given.amount, `${path}.amount`);
  checkCurrency(given.currency, `${path}.currency`);
}

function checkContribution(value: unknown, path: string): void {
  checkHolder(value, path);
  const { how, given } = asRecord(value, path);
  if (how !== 'cash' && how !== 'atm' && how !== 'exchange') failUnknown(`${path}.how`);
  if (how === 'exchange') checkGiven(given, `${path}.given`);
  else if (given !== undefined) fail(`${path}.given`, 'belongs to an exchange only');
}

function checkBillItem(value: unknown, path: string): void {
  const item = asRecord(value, path);
  checkText(item.label, `${path}.label`);
  checkInteger(item.amount, `${path}.amount`);
  checkList(item.people, `${path}.people`, checkId);
}

function checkSplit(value: unknown, path: string): void {
  const split = asRecord(value, path);
  switch (split.mode) {
    case 'equal':
      return checkList(split.people, `${path}.people`, checkId);
    case 'weights':
      return checkMap(split.weights, `${path}.weights`, checkId, checkInteger);
    case 'exact':
      return checkMap(split.amounts, `${path}.amounts`, checkId, checkInteger);
    case 'items':
      return checkList(split.items, `${path}.items`, checkBillItem);
    default:
      failUnknown(`${path}.mode`);
  }
}

function checkEntry(value: unknown, path: string): void {
  const entry = asRecord(value, path);
  checkDate(entry.date, `${path}.date`);
  checkText(entry.title, `${path}.title`);
  checkTime(entry.createdAt, `${path}.createdAt`);
  checkOptional(entry.note, `${path}.note`, checkText);
  checkOptional(entry.category, `${path}.category`, checkText);
  checkOptional(entry.needsInfo, `${path}.needsInfo`, checkBoolean);
  switch (entry.kind) {
    case 'expense':
    case 'refund':
      checkList(entry.payments, `${path}.payments`, checkPayment);
      checkSplit(entry.split, `${path}.split`);
      checkOptional(entry.rates, `${path}.rates`, checkRates);
      return;
    case 'transfer':
      checkId(entry.from, `${path}.from`);
      checkId(entry.to, `${path}.to`);
      checkInteger(entry.amount, `${path}.amount`);
      checkCurrency(entry.currency, `${path}.currency`);
      checkOptional(entry.isSettlement, `${path}.isSettlement`, checkBoolean);
      checkOptional(entry.tripAmount, `${path}.tripAmount`, checkInteger);
      checkOptional(entry.fromGroupCash, `${path}.fromGroupCash`, checkBoolean);
      checkOptional(entry.toGroupCash, `${path}.toGroupCash`, checkBoolean);
      return;
    case 'exchange':
      checkList(entry.given, `${path}.given`, checkPayment);
      checkList(entry.received, `${path}.received`, checkPayment);
      return;
    case 'pool':
      checkCurrency(entry.currency, `${path}.currency`);
      checkList(entry.contributions, `${path}.contributions`, checkContribution);
      checkList(entry.holders, `${path}.holders`, checkHolder);
      return;
    default:
      failUnknown(`${path}.kind`);
  }
}

function checkEntityData(event: Record<string, unknown>, tripId: Id, entityId: Id, path: string): void {
  const { entity, data } = event;
  if (entity !== 'trip' && entity !== 'person' && entity !== 'entry') failUnknown(`${path}.entity`);
  if (entity === 'trip' && entityId !== tripId) fail(`${path}.entityId`, 'does not match the trip');
  if (data === null && entity !== 'trip') return;

  const dataPath = `${path}.data`;
  const record = asRecord(data, dataPath);
  if (record.id !== entityId) fail(`${dataPath}.id`, 'does not match its event');
  if (entity === 'trip') return checkTrip(data, dataPath);
  if (record.tripId !== tripId) fail(`${dataPath}.tripId`, 'belongs to another trip');
  if (entity === 'person') checkText(record.name, `${dataPath}.name`);
  else checkEntry(data, dataPath);
}

export function checkEvents(values: unknown[], known: TripEvent[] = []): TripEvent[] {
  const eventIds = new Set<Id>();
  const entities = new Map<Id, unknown>(known.map((event) => [event.entityId, event.entity]));
  let tripId = known[0]?.tripId;
  values.forEach((value, index) => {
    const path = `events[${index}]`;
    const event = asRecord(value, path);
    const id = asId(event.id, `${path}.id`);
    if (eventIds.has(id)) fail(`${path}.id`, 'is used twice');
    eventIds.add(id);

    const eventTripId = asId(event.tripId, `${path}.tripId`);
    tripId ??= eventTripId;
    if (eventTripId !== tripId) fail(`${path}.tripId`, 'belongs to another trip');

    const entityId = asId(event.entityId, `${path}.entityId`);
    if (entities.has(entityId) && entities.get(entityId) !== event.entity) fail(`${path}.entity`, 'changed its type');
    entities.set(entityId, event.entity);

    if (event.basedOn !== null) checkId(event.basedOn, `${path}.basedOn`);
    checkText(event.author, `${path}.author`);
    checkTime(event.at, `${path}.at`);
    checkOptional(event.seq, `${path}.seq`, checkInteger);
    checkOptional(event.seenConflict, `${path}.seenConflict`, checkBoolean);
    checkEntityData(event, tripId, entityId, path);
  });
  return values as TripEvent[];
}

/** Holds changes from a shared trip to the same rules as a backup file; `known` is what this phone already has of it. */
export function checkDownloaded(values: unknown[], known: TripEvent[]): TripEvent[] {
  const events = checkEvents(values, known);
  const state = reduceEvents(mergeDownloaded(known, events));
  if (state.trip) computeLedger(state.trip, state.people, state.entries);
  return events;
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch (cause) {
    throw new BackupError('This file is not a backup: it does not contain valid JSON.', { cause });
  }
}

export function parseBackup(text: string): ParsedBackup {
  const json = parseJson(text);
  if (typeof json !== 'object' || json === null || !('format' in json) || json.format !== backupFormat) {
    throw new BackupError('This file is not a Splitrek backup.');
  }
  const file = asRecord(json, 'backup');
  if (file.version !== backupVersion) {
    throw new BackupError(`This app cannot read backup version ${JSON.stringify(file.version)}. Update the app and try again.`);
  }
  const events = checkEvents(asList(file.events, 'events'));
  const state = reduceEvents(events);
  if (!state.trip) throw new BackupError('This backup does not contain a trip.');
  // A backup that breaks the calculation must fail here, before it is stored on the phone.
  computeLedger(state.trip, state.people, state.entries);
  return { tripId: state.trip.id, trip: state.trip, state, events };
}
