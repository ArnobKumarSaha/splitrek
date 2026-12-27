import { useState } from 'react';

import { Calendar } from './Calendar';
import { isValidDate, localToday, shiftDate, shortDate } from './dates';
import { Group } from './Group';
import { OptionGrid } from './OptionGrid';

type DateChoice = 'today' | 'yesterday' | 'other';

interface DateFieldProps {
  value: string;
  onChange: (date: string) => void;
  error?: string;
}

export function DateField({ value, onChange, error }: DateFieldProps) {
  const [isOpen, setIsOpen] = useState(false);
  const today = localToday();
  const yesterday = shiftDate(today, -1);
  const isValid = isValidDate(value);
  const choice = !isValid ? '' : value === today ? 'today' : value === yesterday ? 'yesterday' : 'other';
  const select = (date: string) => {
    onChange(date);
    setIsOpen(false);
  };
  const choose = (next: DateChoice) => {
    if (next === 'other') setIsOpen(!isOpen);
    else select(next === 'today' ? today : yesterday);
  };
  return (
    <Group label="Date" error={error}>
      <OptionGrid
        label="Day"
        columns={3}
        value={choice}
        options={[
          { value: 'today', label: 'Today', icon: 'today' },
          { value: 'yesterday', label: 'Yesterday', icon: 'arrow-undo' },
          { value: 'other', label: choice === 'other' ? shortDate(value) : 'Other day', icon: 'calendar' },
        ]}
        onChange={choose}
      />
      {isOpen ? <Calendar value={isValid ? value : today} today={today} onSelect={select} /> : null}
    </Group>
  );
}
