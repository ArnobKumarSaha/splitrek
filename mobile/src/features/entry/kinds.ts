import { kindIcons } from '@/lib/icons';
import type { IconName } from '@/lib/icons';

import { isHandoverDraft } from './draft';
import type { Draft, EntryKind } from './draft';

interface KindText {
  label: string;
  meaning: string;
  titleLabel: string;
  titleHint: string;
  /** Used in "Edit collection" and "Save collection". */
  noun: string;
  newTitle: string;
}

const kindTexts: Record<EntryKind, KindText> = {
  expense: {
    label: 'Expense',
    meaning: 'Someone paid for something people share',
    titleLabel: 'What was it for?',
    titleHint: 'e.g. Dinner',
    noun: 'expense',
    newTitle: 'New expense',
  },
  transfer: {
    label: 'Transfer',
    meaning: 'Someone handed cash to someone else',
    titleLabel: 'What was it for? (optional)',
    titleHint: 'e.g. Paying back for lunch',
    noun: 'transfer',
    newTitle: 'New transfer',
  },
  exchange: {
    label: 'Exchange',
    meaning: 'Someone swapped one currency for another',
    titleLabel: 'Where or why? (optional)',
    titleHint: 'e.g. Airport money changer',
    noun: 'exchange',
    newTitle: 'New exchange',
  },
  refund: {
    label: 'Refund',
    meaning: 'Money came back, such as a deposit',
    titleLabel: 'What was refunded?',
    titleHint: 'e.g. Hotel deposit',
    noun: 'refund',
    newTitle: 'New refund',
  },
  pool: {
    label: 'Collect cash',
    meaning: 'People bring cash for the group, and someone keeps it',
    titleLabel: 'Where or why? (optional)',
    titleHint: 'e.g. Airport ATM',
    noun: 'collection',
    newTitle: 'Collect cash',
  },
};

const handoverText: KindText = {
  label: 'Hand over',
  meaning: 'Someone passes group cash on, and the other person holds it for the group',
  titleLabel: 'What was it for? (optional)',
  titleHint: 'e.g. Cash for the market',
  noun: 'handover',
  newTitle: 'Hand over cash',
};

export const draftText = (draft: Draft): KindText => (isHandoverDraft(draft) ? handoverText : kindTexts[draft.kind]);

export const kindOptions: { value: EntryKind; label: string; icon: IconName }[] = (
  ['expense', 'transfer', 'exchange', 'refund'] as const
).map((value) => ({ value, label: kindTexts[value].label, icon: kindIcons[value] }));
