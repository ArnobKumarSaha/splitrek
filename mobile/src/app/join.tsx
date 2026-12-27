import { Stack, useLocalSearchParams } from 'expo-router';

import { JoinTrip } from '@/features/sync/JoinTrip';

export default function JoinScreen() {
  // On phones the router decodes a link twice, which moves the part after "#" out of `link`.
  const { link = '', '#': hash } = useLocalSearchParams<{ link?: string; '#'?: string }>();
  const fullLink = hash && !link.includes('#') ? `${link}#${hash}` : link;
  return (
    <>
      <Stack.Screen options={{ title: 'Join a trip' }} />
      <JoinTrip key={fullLink} initialLink={fullLink} />
    </>
  );
}
