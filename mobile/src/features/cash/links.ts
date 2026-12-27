import type { Id } from '@splitrek/core';
import { router } from 'expo-router';

type NewEntry = { kind: 'pool' | 'refund' } | { handover: '1'; to?: Id; date?: string };

export const openNewEntry = (tripId: Id, entry: NewEntry) =>
  router.push({ pathname: '/trip/[tripId]/entry/[entryId]', params: { tripId, entryId: 'new', ...entry } });

export const openEntry = (tripId: Id, entryId: Id) =>
  router.push({ pathname: '/trip/[tripId]/entry/[entryId]', params: { tripId, entryId } });

export const openCash = (tripId: Id) => router.push({ pathname: '/trip/[tripId]/cash', params: { tripId } });

export const openCount = (tripId: Id) => router.push({ pathname: '/trip/[tripId]/count', params: { tripId } });
