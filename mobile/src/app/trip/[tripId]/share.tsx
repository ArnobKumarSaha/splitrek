import { Stack, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { View } from 'react-native';
import type { ViewInstance } from 'react-native';

import { Button, Screen, Txt } from '@/components/ui';
import { AllSettled } from '@/features/balances/AllSettled';
import { ProblemList } from '@/features/balances/ProblemList';
import { ResultCard } from '@/features/balances/ResultCard';
import { resultText } from '@/features/balances/resultText';
import { tripBalances } from '@/features/balances/settlement';
import { canShareImage, shareImage, shareText, shareTextLabel } from '@/features/balances/shareResult';
import { TripMissing } from '@/features/balances/TripMissing';
import { errorText } from '@/features/balances/wording';
import { useTrip } from '@/store/tripStore';
import { radius, space } from '@/theme';

export default function ShareScreen() {
  const { tripId } = useLocalSearchParams<{ tripId: string }>();
  const state = useTrip(tripId);
  const card = useRef<ViewInstance>(null);
  const [sharing, setSharing] = useState<'text' | 'image'>();
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  if (!state?.trip) return <TripMissing />;

  const { trip, entries } = state;
  const balances = tripBalances(trip, state);
  const { problems } = balances.ledger;
  const title = <Stack.Screen options={{ title: 'Share who pays whom' }} />;
  if (problems.length > 0) {
    return (
      <Screen>
        {title}
        <ProblemList trip={trip} entries={entries} problems={problems} heading="Fix these before sharing" />
      </Screen>
    );
  }
  if (balances.payments.length === 0) {
    return (
      <Screen>
        {title}
        <AllSettled hasEntries={entries.length > 0} />
      </Screen>
    );
  }

  const share = async (kind: 'text' | 'image') => {
    setSharing(kind);
    setMessage('');
    setError('');
    try {
      if (kind === 'text') setMessage(await shareText(resultText(balances)));
      else await shareImage(card);
    } catch (cause) {
      setError(`Could not share: ${errorText(cause)}`);
    }
    setSharing(undefined);
  };

  const footer = (
    <View style={{ gap: space.sm }}>
      {message ? <Txt align="center">{message}</Txt> : null}
      {error ? <Txt color="negative">{error}</Txt> : null}
      {canShareImage ? (
        <Button
          label="Share as image"
          icon="image-outline"
          busy={sharing === 'image'}
          disabled={sharing === 'text'}
          onPress={() => void share('image')}
        />
      ) : null}
      <Button
        label={shareTextLabel}
        icon="chatbubble-ellipses-outline"
        kind={canShareImage ? 'secondary' : 'primary'}
        busy={sharing === 'text'}
        disabled={sharing === 'image'}
        onPress={() => void share('text')}
      />
    </View>
  );
  return (
    <Screen footer={footer}>
      {title}
      <View style={{ borderRadius: radius.lg, overflow: 'hidden' }}>
        <ResultCard balances={balances} ref={card} />
      </View>
    </Screen>
  );
}
