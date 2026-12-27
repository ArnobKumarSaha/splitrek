import { View } from 'react-native';

import { Card, Icon, Txt } from '@/components/ui';
import { space } from '@/theme';

export function AllSettled({ hasEntries }: { hasEntries: boolean }) {
  return (
    <Card>
      <View style={{ alignItems: 'center', gap: space.sm, paddingVertical: space.lg }}>
        <Icon name={hasEntries ? 'checkmark-circle' : 'receipt-outline'} size={56} color={hasEntries ? 'positive' : 'muted'} />
        <Txt variant="title" align="center">
          {hasEntries ? 'Everyone is settled up' : 'Nothing to settle yet'}
        </Txt>
        <Txt color="muted" align="center">
          {hasEntries ? 'Nobody owes anything. No payments needed.' : 'Add what you spend, and this page will show who should pay whom.'}
        </Txt>
      </View>
    </Card>
  );
}
