import type { Entry, Id, Payment, Pool, Split } from './types.ts';

export type EntryProblem =
  | 'invalidAmount'
  | 'noPayer'
  | 'noParticipants'
  | 'unknownPerson'
  | 'splitTotalMismatch'
  | 'splitNeedsOneCurrency'
  | 'samePerson'
  | 'exchangeSideNeedsOneCurrency'
  | 'exchangeNeedsTwoCurrencies'
  | 'noHolder'
  | 'holdersTotalMismatch';

const isPositive = (value: number) => Number.isSafeInteger(value) && value > 0;
const isShare = (value: number) => Number.isSafeInteger(value) && value >= 0;
const sum = (values: number[]) => values.reduce((acc, value) => acc + value, 0);
const currenciesOf = (payments: Payment[]) => new Set(payments.map((payment) => payment.currency));

export function splitPeople(split: Split): Id[] {
  switch (split.mode) {
    case 'equal':
      return split.people;
    case 'weights':
      return Object.keys(split.weights);
    case 'exact':
      return Object.keys(split.amounts);
    case 'items':
      return split.items.flatMap((item) => item.people);
  }
}

export function entryPeople(entry: Entry): Id[] {
  switch (entry.kind) {
    case 'expense':
    case 'refund':
      return [...entry.payments.map((payment) => payment.personId), ...splitPeople(entry.split)];
    case 'transfer':
      return [entry.from, entry.to];
    case 'exchange':
      return [...entry.given, ...entry.received].map((payment) => payment.personId);
    case 'pool':
      return [...entry.contributions, ...entry.holders].map((line) => line.personId);
  }
}

function checkPayments(payments: Payment[]): EntryProblem[] {
  if (payments.length === 0) return ['noPayer'];
  return payments.every((payment) => isPositive(payment.amount)) ? [] : ['invalidAmount'];
}

function checkSplit(split: Split, payments: Payment[]): EntryProblem[] {
  const problems: EntryProblem[] = [];
  if (split.mode === 'equal') {
    return split.people.length === 0 ? ['noParticipants'] : [];
  }
  if (split.mode === 'weights') {
    const weights = Object.values(split.weights);
    if (!weights.every(isShare)) problems.push('invalidAmount');
    if (sum(weights) <= 0) problems.push('noParticipants');
    return problems;
  }
  const amounts =
    split.mode === 'exact' ? Object.values(split.amounts) : split.items.map((item) => item.amount);
  if (!amounts.every(isShare)) problems.push('invalidAmount');
  if (amounts.length === 0) problems.push('noParticipants');
  if (split.mode === 'items' && split.items.some((item) => item.people.length === 0)) {
    problems.push('noParticipants');
  }
  if (currenciesOf(payments).size > 1) problems.push('splitNeedsOneCurrency');
  else if (sum(amounts) !== sum(payments.map((payment) => payment.amount))) problems.push('splitTotalMismatch');
  return problems;
}

function checkPool({ currency, contributions, holders }: Pool): EntryProblem[] {
  const problems: EntryProblem[] = [];
  if (contributions.length === 0) problems.push('noPayer');
  if (holders.length === 0) problems.push('noHolder');
  const given = contributions.flatMap((line) => (line.given ? [line.given] : []));
  if (![...contributions, ...holders, ...given].every((line) => isPositive(line.amount))) problems.push('invalidAmount');
  if (given.some((line) => line.currency === currency)) problems.push('exchangeNeedsTwoCurrencies');
  if (sum(contributions.map((line) => line.amount)) !== sum(holders.map((line) => line.amount))) {
    problems.push('holdersTotalMismatch');
  }
  return problems;
}

export function validateEntry(entry: Entry, people: ReadonlySet<Id>): EntryProblem[] {
  const problems: EntryProblem[] = [];
  switch (entry.kind) {
    case 'expense':
    case 'refund':
      problems.push(...checkPayments(entry.payments), ...checkSplit(entry.split, entry.payments));
      break;
    case 'transfer':
      if (!isPositive(entry.amount)) problems.push('invalidAmount');
      if (entry.tripAmount !== undefined && !isPositive(entry.tripAmount)) problems.push('invalidAmount');
      if (entry.from === entry.to) problems.push('samePerson');
      break;
    case 'exchange': {
      problems.push(...checkPayments(entry.given), ...checkPayments(entry.received));
      const given = currenciesOf(entry.given);
      const received = currenciesOf(entry.received);
      if (given.size > 1 || received.size > 1) problems.push('exchangeSideNeedsOneCurrency');
      else if ([...given][0] === [...received][0]) problems.push('exchangeNeedsTwoCurrencies');
      break;
    }
  }
  if (entry.kind === 'pool') problems.push(...checkPool(entry));
  if (entryPeople(entry).some((id) => !people.has(id))) problems.push('unknownPerson');
  return [...new Set(problems)];
}
