import type { Id } from '@splitrek/core';
import { router } from 'expo-router';

import { Button } from '@/components/ui';
import { Notice } from '@/features/balances/Notice';

import { listNames } from './restore';
import type { RestorePlan } from './restore';

function askText({ returning, problems }: RestorePlan): string {
  const sentences: string[] = [];
  if (returning.length > 0) {
    const [was, them] = returning.length > 1 ? ['were', 'them'] : ['was', 'this person'];
    sentences.push(
      `${listNames(returning)} ${was} removed from the trip. Without ${them} the entry would not count and nobody could settle up, so restoring it also brings ${them} back.`,
    );
  }
  if (problems.length > 0) {
    sentences.push(`${problems.join('. ')}. Until you fix this, the entry will not count and nobody can settle up.`);
  }
  return sentences.join(' ');
}

export function RestoreNotice({ tripId, plan }: { tripId: Id; plan: RestorePlan }) {
  if (!plan.blocked) {
    const heading = plan.returning.length > 0 ? `Bring back ${listNames(plan.returning)} too?` : 'This entry needs fixing';
    return <Notice heading={heading} text={askText(plan)} />;
  }
  return (
    <Notice heading="This cannot be restored now" text={plan.blocked}>
      {plan.returning.length > 0 ? (
        <Button
          kind="secondary"
          icon="create-outline"
          label="Edit trip"
          onPress={() => router.push({ pathname: '/trip/[tripId]/settings', params: { tripId } })}
        />
      ) : null}
    </Notice>
  );
}
