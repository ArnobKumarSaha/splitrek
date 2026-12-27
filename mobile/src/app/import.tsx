import { getDocumentAsync } from 'expo-document-picker';
import { router, Stack } from 'expo-router';
import { useState } from 'react';

import { Button, Screen } from '@/components/ui';
import { parseBackup } from '@/features/backup/backup';
import type { ParsedBackup } from '@/features/backup/backup';
import { BackupSummary } from '@/features/backup/BackupSummary';
import { ImportSteps } from '@/features/backup/ImportSteps';
import { readPicked } from '@/features/backup/readPicked';
import { Notice } from '@/features/balances/Notice';
import { errorText } from '@/features/balances/wording';
import { importEvents } from '@/store/tripStore';

const maxBytes = 50 * 1024 * 1024;

async function pickBackup(): Promise<ParsedBackup | undefined> {
  // Android labels .json files inconsistently, so filtering by type would hide valid backups.
  const result = await getDocumentAsync({ type: '*/*', copyToCacheDirectory: true, base64: false });
  if (result.canceled) return undefined;
  const asset = result.assets[0];
  if (!asset) throw new Error('No file was selected.');
  if ((asset.size ?? 0) > maxBytes) throw new Error('This file is too large to be a trip backup.');
  return parseBackup(await readPicked(asset));
}

export default function ImportScreen() {
  const [backup, setBackup] = useState<ParsedBackup>();
  const [busy, setBusy] = useState<'pick' | 'save'>();
  const [error, setError] = useState('');

  const choose = async () => {
    setBusy('pick');
    setError('');
    try {
      const picked = await pickBackup();
      if (picked) setBackup(picked);
    } catch (cause) {
      setBackup(undefined);
      setError(errorText(cause));
    }
    setBusy(undefined);
  };

  const save = async ({ events, tripId }: ParsedBackup) => {
    setBusy('save');
    setError('');
    try {
      await importEvents(events);
      router.replace(`/trip/${tripId}`);
    } catch (cause) {
      setError(errorText(cause));
    }
    setBusy(undefined);
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Import a trip' }} />
      {backup ? null : <ImportSteps />}
      {error ? <Notice heading="Import failed" text={error} /> : null}
      {backup ? <BackupSummary backup={backup} isSaving={busy === 'save'} onConfirm={() => save(backup)} /> : null}
      <Button
        label={backup || error ? 'Choose another file' : 'Choose backup file'}
        icon="folder-open-outline"
        kind={backup ? 'secondary' : 'primary'}
        busy={busy === 'pick'}
        disabled={busy !== undefined}
        onPress={choose}
      />
    </Screen>
  );
}
