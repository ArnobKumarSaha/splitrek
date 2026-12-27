import type { Currency } from '@splitrek/core';
import { useState } from 'react';
import { View } from 'react-native';

import { Button } from '@/components/ui';
import { space } from '@/theme';

import { currencyCodeError } from './currencies';
import { CurrencyInput } from './CurrencyInput';
import { ErrorText } from './ErrorText';
import { useAction } from './useAction';

interface CurrencySettingProps {
  label: string;
  hint: string;
  value: Currency;
  onSave: (currency: Currency) => Promise<void>;
}

export function CurrencySetting({ label, hint, value, onSave }: CurrencySettingProps) {
  const [draft, setDraft] = useState(value);
  const { busy, error, run } = useAction();
  const invalid = currencyCodeError(draft);
  return (
    <View style={{ gap: space.md }}>
      <CurrencyInput label={label} hint={hint} value={draft} onChange={setDraft} error={invalid} />
      {!invalid && draft !== value ? (
        <Button label={`Change to ${draft}`} busy={busy} onPress={() => run(() => onSave(draft))} />
      ) : null}
      <ErrorText message={error} />
    </View>
  );
}
