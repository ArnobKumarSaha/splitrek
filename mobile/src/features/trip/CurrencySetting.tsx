import type { Currency } from '@splitrek/core';
import { useState } from 'react';

import { Button, Card } from '@/components/ui';

import { isCurrencyCode } from './currencies';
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
  const isValid = isCurrencyCode(draft);
  return (
    <Card>
      <CurrencyInput
        label={label}
        hint={hint}
        value={draft}
        onChange={setDraft}
        error={isValid ? undefined : 'Enter 3 letters, for example USD'}
      />
      {isValid && draft !== value ? (
        <Button label={`Change to ${draft}`} busy={busy} onPress={() => run(() => onSave(draft))} />
      ) : null}
      <ErrorText message={error} />
    </Card>
  );
}
