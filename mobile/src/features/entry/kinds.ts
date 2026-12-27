import { kindIcons } from '@/lib/icons';
import type { IconName } from '@/lib/icons';

import type { EntryKind } from './draft';

interface KindText {
  label: string;
  meaning: string;
  titleLabel: string;
  titleHint: string;
}

export const kindTexts: Record<EntryKind, KindText> = {
  expense: {
    label: 'Expense',
    meaning: 'Someone paid for something people share',
    titleLabel: 'What was it for?',
    titleHint: 'e.g. Dinner',
  },
  transfer: {
    label: 'Transfer',
    meaning: 'Someone handed cash to someone else',
    titleLabel: 'What was it for? (optional)',
    titleHint: 'e.g. Paying back for lunch',
  },
  exchange: {
    label: 'Exchange',
    meaning: 'Someone swapped one currency for another',
    titleLabel: 'Where or why? (optional)',
    titleHint: 'e.g. Airport money changer',
  },
  refund: {
    label: 'Refund',
    meaning: 'Money came back, such as a deposit',
    titleLabel: 'What was refunded?',
    titleHint: 'e.g. Hotel deposit',
  },
};

export const kindOptions: { value: EntryKind; label: string; icon: IconName }[] = (
  ['expense', 'transfer', 'exchange', 'refund'] as const
).map((value) => ({ value, label: kindTexts[value].label, icon: kindIcons[value] }));
