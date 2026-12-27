import { useState } from 'react';

import { Chip, Row } from '@/components/ui';
import { Calendar } from '@/features/entry/Calendar';
import { localToday, monthOf, shortDate } from '@/features/entry/dates';
import { Group } from '@/features/entry/Group';
import { TextButton } from '@/features/entry/TextButton';

interface DateRangeProps {
  from?: string;
  to?: string;
  /** First and last entry dates, where the calendars open. */
  first: string;
  last: string;
  onChange: (range: { from?: string; to?: string }) => void;
}

export function DateRange({ from, to, first, last, onChange }: DateRangeProps) {
  const [open, setOpen] = useState<'from' | 'to' | null>(null);
  const toggle = (end: 'from' | 'to') => setOpen(open === end ? null : end);
  const select = (date: string) => {
    if (open === 'from') onChange({ from: date, to: to && to < date ? date : to });
    else onChange({ from: from && from > date ? date : from, to: date });
    setOpen(null);
  };
  const shown = open === 'from' ? (from ?? monthOf(first)) : (to ?? monthOf(last));
  return (
    <Group label="Dates">
      <Row wrap>
        <Chip
          icon="calendar"
          label={from ? `From ${shortDate(from)}` : 'From any day'}
          selected={Boolean(from)}
          onPress={() => toggle('from')}
        />
        <Chip
          icon="calendar"
          label={to ? `To ${shortDate(to)}` : 'To any day'}
          selected={Boolean(to)}
          onPress={() => toggle('to')}
        />
      </Row>
      {open ? <Calendar key={open} value={shown} today={localToday()} onSelect={select} /> : null}
      {from || to ? <TextButton icon="close" label="Any day" onPress={() => onChange({})} /> : null}
    </Group>
  );
}
