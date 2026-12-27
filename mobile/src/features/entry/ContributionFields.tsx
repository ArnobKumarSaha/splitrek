import { currencyDecimals } from '@splitrek/core';
import type { Contribution, Currency, Person } from '@splitrek/core';
import { useState } from 'react';
import { View } from 'react-native';

import { Icon, NumberField, Txt } from '@/components/ui';
import type { IconName } from '@/lib/icons';
import { space } from '@/theme';

import { AmountInput } from './AmountInput';
import { errorKey } from './draftFields';
import type { DraftErrors } from './draftFields';
import { contributionRateText } from './draftMath';
import { Group } from './Group';
import { OptionGrid } from './OptionGrid';
import { PersonPicker } from './PeoplePickers';
import type { ContributionDraft } from './poolDraft';
import { TextButton } from './TextButton';

const ways: { value: Contribution['how']; label: string; icon: IconName }[] = [
  { value: 'cash', label: 'Cash', icon: 'cash' },
  { value: 'atm', label: 'ATM', icon: 'card' },
  { value: 'exchange', label: 'Exchange', icon: 'swap-horizontal' },
];

interface ContributionFieldsProps {
  line: ContributionDraft;
  currency: Currency;
  people: Person[];
  suggestions: Currency[];
  errors: DraftErrors;
  /** Tells several contributions apart, such as " 2". */
  suffix: string;
  autoFocus: boolean;
  canAddFee: boolean;
  onChange: (patch: Partial<ContributionDraft>) => void;
  onChangeCurrency: (currency: Currency) => void;
}

export function ContributionFields(props: ContributionFieldsProps) {
  const { line, currency, people, suggestions, errors, suffix, autoFocus, canAddFee, onChange, onChangeCurrency } = props;
  const rate = contributionRateText(line, currency);
  return (
    <>
      <AmountInput
        label={`Amount${suffix}`}
        amount={line.amount}
        currency={currency}
        suggestions={suggestions}
        isHero={suffix === ''}
        autoFocus={autoFocus}
        onChangeAmount={(amount) => onChange({ amount })}
        onChangeCurrency={onChangeCurrency}
        error={errors[errorKey.amount(line.key)]}
      />
      <PersonPicker
        label={`Brought by${suffix}`}
        people={people}
        value={line.personId}
        onChange={(personId) => onChange({ personId })}
        error={errors[errorKey.person(line.key)]}
      />
      <Group label="How?">
        <OptionGrid
          label={`How${suffix}`}
          options={ways}
          value={line.how}
          columns={3}
          onChange={(how) => onChange({ how })}
        />
      </Group>
      {line.how === 'exchange' ? (
        <View style={{ gap: space.sm }}>
          <AmountInput
            label={`Exchanged${suffix}`}
            amount={line.givenAmount}
            currency={line.givenCurrency}
            suggestions={suggestions}
            onChangeAmount={(givenAmount) => onChange({ givenAmount })}
            onChangeCurrency={(givenCurrency) => onChange({ givenCurrency })}
            error={errors[errorKey.given(line.key)]}
          />
          {rate ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
              <Icon name="trending-up" size={20} color="primary" />
              <Txt bold>{`Rate: ${rate}`}</Txt>
            </View>
          ) : null}
        </View>
      ) : null}
      {line.how === 'atm' && canAddFee ? (
        <FeeField
          fee={line.fee}
          currency={currency}
          suffix={suffix}
          error={errors[errorKey.fee(line.key)]}
          onChange={(fee) => onChange({ fee })}
        />
      ) : null}
    </>
  );
}

interface FeeFieldProps {
  fee: string;
  currency: Currency;
  suffix: string;
  error?: string;
  onChange: (fee: string) => void;
}

function FeeField({ fee, currency, suffix, error, onChange }: FeeFieldProps) {
  const [isOpen, setIsOpen] = useState(fee !== '');
  if (!isOpen) {
    return (
      <TextButton
        label="Add ATM fee"
        icon="add-circle"
        accessibilityLabel={`Add ATM fee${suffix}`}
        onPress={() => setIsOpen(true)}
      />
    );
  }
  return (
    <View style={{ gap: space.xs }}>
      <NumberField
        label={`ATM fee${suffix} in ${currency} (optional)`}
        value={fee}
        onChangeText={onChange}
        whole={currencyDecimals(currency) === 0}
        error={error}
        autoFocus
      />
      <Txt variant="small" color="muted">
        Saved as its own expense, paid with their own money and shared by everyone.
      </Txt>
    </View>
  );
}
