import type { Currency } from '@splitrek/core';
import { View } from 'react-native';

import { Card, Icon, Txt } from '@/components/ui';
import { space } from '@/theme';

export function MissingRates({ missing, tripCurrency }: { missing: Currency[]; tripCurrency: Currency }) {
  if (missing.length === 0) return null;
  return (
    <Card tone="warning">
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <Icon name="warning" color="onWarning" />
        <View style={{ flex: 1 }}>
          <Txt variant="small" color="onWarning">
            {`No rate from ${missing.join(' or ')} to ${tripCurrency} yet. You can save now, but this entry stays out of the balances until there is a rate.`}
          </Txt>
        </View>
      </View>
    </Card>
  );
}
