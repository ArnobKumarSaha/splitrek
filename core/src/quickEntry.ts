import { parseAmount } from './money.ts';
import type { Currency, Id, Minor, Person } from './types.ts';

export type QuickEntryIssue =
  | { type: 'noAmount' | 'noPayer' }
  | {
      type:
        | 'badAmount'
        | 'badDate'
        | 'unknownCurrency'
        | 'amountWithoutPerson'
        | 'personWithoutAmount'
        | 'severalPeople'
        | 'unclearSharers';
      text: string;
    };

export interface QuickPayment {
  personId: Id | null;
  amount: Minor;
  currency: Currency;
}

export interface QuickEntry {
  title: string;
  date: string;
  payments: QuickPayment[];
  /** Null when the text does not say who shares it. */
  sharers: Id[] | null;
  /** What the text left open. The words concerned stay in the title, so nothing typed is lost. */
  issues: QuickEntryIssue[];
}

export interface QuickEntryContext {
  people: Person[];
  /** The trip's own currency comes first and is used when the text names none. */
  currencies: [Currency, ...Currency[]];
  /** YYYY-MM-DD */
  today: string;
}

type Token =
  | { kind: 'word'; text: string }
  | { kind: 'amount'; text: string; amount: Minor; currency: Currency }
  | { kind: 'person'; text: string; personId: Id };

const keyOf = (text: string) => text.toLocaleLowerCase();
const isNumber = (word: string | undefined) => word !== undefined && /^\d[\d.,]*$/.test(word);
const isWord = (token: Token | undefined, ...words: string[]) =>
  token?.kind === 'word' && words.includes(keyOf(token.text));

function dayBefore(date: string): string {
  const day = new Date(`${date}T00:00:00Z`);
  day.setUTCDate(day.getUTCDate() - 1);
  return day.toISOString().slice(0, 10);
}

function isRealDate(text: string): boolean {
  const time = Date.parse(`${text}T00:00:00Z`);
  return !Number.isNaN(time) && new Date(time).toISOString().slice(0, 10) === text;
}

function takeDate(words: string[], today: string, issues: QuickEntryIssue[]): { date: string; rest: string[] } {
  const index = words.findIndex((word) => /^(today|yesterday|\d{4}-\d{2}-\d{2})$/i.test(word));
  const word = words[index];
  if (word === undefined) return { date: today, rest: words };
  const date = keyOf(word) === 'today' ? today : keyOf(word) === 'yesterday' ? dayBefore(today) : word;
  if (!isRealDate(date)) {
    issues.push({ type: 'badDate', text: word });
    return { date: today, rest: words };
  }
  return { date, rest: words.filter((_, other) => other !== index) };
}

function readTokens(words: string[], { people, currencies }: QuickEntryContext, issues: QuickEntryIssue[]): Token[] {
  const codeOf = (word: string | undefined) => currencies.find((code) => code === word?.toUpperCase());
  const names = people
    .map((person) => ({ id: person.id, words: keyOf(person.name).trim().split(/\s+/) }))
    .sort((a, b) => b.words.length - a.words.length);
  const tokens: Token[] = [];

  for (let index = 0; index < words.length; ) {
    const word = words[index] ?? '';
    const next = words[index + 1];
    const joined = /^(\d[\d.,]*)([a-z]{3})$/i.exec(word);
    const code = isNumber(next) && !isNumber(words[index - 1]) ? codeOf(word) : undefined;
    const number = code ? next : codeOf(joined?.[2]) ? joined?.[1] : isNumber(word) ? word : undefined;
    if (number !== undefined) {
      const after = code || joined ? undefined : codeOf(next);
      const currency = code ?? codeOf(joined?.[2]) ?? after ?? currencies[0];
      const length = code || after ? 2 : 1;
      const text = words.slice(index, index + length).join(' ');
      const amount = parseAmount(number, currency);
      if (amount) tokens.push({ kind: 'amount', text, amount, currency });
      else {
        issues.push({ type: 'badAmount', text });
        tokens.push({ kind: 'word', text });
      }
      if (length === 1 && next && /^[A-Z]{3}$/.test(next) && !names.some((name) => name.words.includes(keyOf(next)))) {
        issues.push({ type: 'unknownCurrency', text: next });
      }
      index += length;
      continue;
    }

    const full = names.filter((name) => name.words.every((part, offset) => part === keyOf(words[index + offset] ?? '')));
    const longest = full[0];
    const matches = longest
      ? full.filter((name) => name.words.length === longest.words.length)
      : names.filter((name) => name.words.includes(keyOf(word)));
    const length = longest?.words.length ?? 1;
    const text = words.slice(index, index + length).join(' ');
    const [match] = matches;
    if (match && matches.length === 1) tokens.push({ kind: 'person', text, personId: match.id });
    else {
      if (match) issues.push({ type: 'severalPeople', text });
      tokens.push({ kind: 'word', text });
    }
    index += length;
  }
  return tokens;
}

function takeSharers(tokens: Token[], people: Person[], issues: QuickEntryIssue[]): { sharers: Id[] | null; rest: Token[] } {
  const start = tokens.map((token) => isWord(token, 'for')).lastIndexOf(true);
  const tail = tokens.slice(start + 1).filter((token) => !isWord(token, 'and', '&'));
  if (start < 0 || tail.length === 0 || tail.some((token) => token.kind === 'amount')) return { sharers: null, rest: tokens };

  const rest = tokens.slice(0, start);
  if (tail.length === 1 && isWord(tail[0], 'all', 'everyone', 'everybody')) {
    return { sharers: people.map((person) => person.id), rest };
  }
  const named = tail.flatMap((token) => (token.kind === 'person' ? [token.personId] : []));
  if (named.length === tail.length) return { sharers: [...new Set(named)], rest };
  if (named.length > 0) {
    issues.push({ type: 'unclearSharers', text: tail.map((token) => token.text).join(', ') });
    const asWords = tokens.slice(start).map((token): Token => ({ kind: 'word', text: token.text }));
    return { sharers: null, rest: [...rest, ...asWords] };
  }
  return { sharers: null, rest: tokens };
}

function dropFillers(tokens: Token[]): Token[] {
  return tokens.filter((token, index) => {
    if (isWord(token, 'paid')) return tokens[index - 1]?.kind !== 'person';
    return !(isWord(token, 'by', 'and', '&') && tokens[index + 1]?.kind === 'person');
  });
}

function takePayments(tokens: Token[], issues: QuickEntryIssue[]): { payments: QuickPayment[]; rest: Token[] } {
  const payments: QuickPayment[] = [];
  const used = new Set<Token>();
  const pay = (amount: Token | undefined, person?: Token) => {
    if (amount?.kind !== 'amount') return;
    payments.push({
      personId: person?.kind === 'person' ? person.personId : null,
      amount: amount.amount,
      currency: amount.currency,
    });
    used.add(amount);
    if (person) used.add(person);
  };
  // "Cake for Ana 650" may name who it was for, so Ana is not taken as the payer.
  const canPay = (index: number) => tokens[index]?.kind === 'person' && !isWord(tokens[index - 1], 'for');

  tokens.forEach((token, index) => {
    if (canPay(index) && tokens[index + 1]?.kind === 'amount') pay(tokens[index + 1], token);
  });
  const amounts = tokens.filter((token) => token.kind === 'amount');
  const [onlyAmount] = amounts;
  if (payments.length === 0 && amounts.length === 1) {
    const persons = tokens.filter((token) => token.kind === 'person');
    pay(onlyAmount, persons.length === 1 ? tokens.find((_, index) => canPay(index)) : undefined);
    if (payments[0]?.personId === null) issues.push({ type: 'noPayer' });
  }

  const rest = tokens.filter((token) => !used.has(token));
  for (const { kind, text } of rest) {
    if (kind === 'amount') issues.push({ type: 'amountWithoutPerson', text });
    if (kind === 'person') issues.push({ type: 'personWithoutAmount', text });
  }
  if (amounts.length === 0) issues.push({ type: 'noAmount' });
  return { payments, rest };
}

/** Reads a short note such as "Breakfast Ana 650 for Ben, Cara". It reports what is unclear instead of guessing. */
export function parseQuickEntry(text: string, context: QuickEntryContext): QuickEntry {
  const issues: QuickEntryIssue[] = [];
  const allWords = text
    .replace(/,(?!\d)/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
  const { date, rest: words } = takeDate(allWords, context.today, issues);
  const { sharers, rest: tokens } = takeSharers(readTokens(words, context, issues), context.people, issues);
  const { payments, rest } = takePayments(dropFillers(tokens), issues);
  const title = rest
    .map((token) => token.text)
    .join(' ')
    .replace(/^for\s+/i, '');
  return { title, date, payments, sharers, issues };
}
