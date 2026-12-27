import type { Id, Person } from '@splitrek/core';

import { isBlankItem, readWeight } from './draft.ts';
import type { Draft } from './draft.ts';
import { money } from './draftMath.ts';
import type { SharePreview } from './draftMath.ts';

function namePeople(ids: Id[], people: Person[]): string {
  const names = people.filter((person) => ids.includes(person.id)).map((person) => person.name);
  if (names.length === people.length && names.length > 2) return `everyone (${names.length})`;
  return names.length <= 2 ? names.join(' and ') : `${names.length} of ${people.length} people`;
}

const filledIn = (texts: Record<Id, string>) =>
  Object.keys(texts).filter((id) => texts[id]?.trim() && readWeight(texts[id]) !== 0);

function equalSummary(draft: Draft, people: Person[], preview: SharePreview | null): string {
  const who = namePeople(draft.equalPeople, people);
  if (!who) return 'Nobody chosen yet';
  const amounts = preview ? [...new Set(Object.values(preview.amounts))] : [];
  if (!preview || amounts.length === 0) return `Shared equally by ${who}`;
  const about = amounts.length > 1 ? 'about ' : '';
  return `Shared equally by ${who}, ${about}${money(Math.max(...amounts), preview.currency)} each`;
}

export function splitSummary(draft: Draft, people: Person[], preview: SharePreview | null): string {
  switch (draft.splitMode) {
    case 'equal':
      return equalSummary(draft, people, preview);
    case 'exact':
      return `Exact amounts for ${namePeople(filledIn(draft.exact), people) || 'nobody yet'}`;
    case 'weights':
      return `Divided by shares between ${namePeople(filledIn(draft.weights), people) || 'nobody yet'}`;
    case 'items': {
      const count = draft.items.filter((item) => !isBlankItem(item)).length;
      return `Divided item by item, ${count} ${count === 1 ? 'item' : 'items'}`;
    }
  }
}
