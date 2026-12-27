import { useGlobalSearchParams } from 'expo-router';
import { useEffect } from 'react';

import { setOpenTrip, startSync } from '@/store/syncStore';

export function SyncRunner() {
  const { tripId } = useGlobalSearchParams<{ tripId?: string }>();
  useEffect(startSync, []);
  useEffect(() => setOpenTrip(tripId), [tripId]);
  return null;
}
