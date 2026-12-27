import { View } from 'react-native';

import { Button, Field } from '@/components/ui';
import { space } from '@/theme';

import { isValidDate, shiftDate } from './dates';

interface DateFieldProps {
  value: string;
  onChange: (date: string) => void;
  error?: string;
}

export function DateField({ value, onChange, error }: DateFieldProps) {
  const canShift = isValidDate(value);
  return (
    <View style={{ gap: space.md }}>
      <Field
        label="Date (YYYY-MM-DD)"
        value={value}
        onChangeText={onChange}
        maxLength={10}
        autoCorrect={false}
        error={error}
      />
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <View style={{ flex: 1 }}>
          <Button
            label="Previous day"
            kind="secondary"
            disabled={!canShift}
            onPress={() => onChange(shiftDate(value, -1))}
          />
        </View>
        <View style={{ flex: 1 }}>
          <Button label="Next day" kind="secondary" disabled={!canShift} onPress={() => onChange(shiftDate(value, 1))} />
        </View>
      </View>
    </View>
  );
}
