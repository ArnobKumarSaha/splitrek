export class BackupError extends Error {}

type Check = (value: unknown, path: string) => void;

export function fail(path: string, reason: string): never {
  throw new BackupError(`This backup is damaged: ${path} ${reason}.`);
}

export function asRecord(value: unknown, path: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) fail(path, 'is not an object');
  return value as Record<string, unknown>;
}

export function asList(value: unknown, path: string): unknown[] {
  if (!Array.isArray(value)) fail(path, 'is not a list');
  return value;
}

export function asText(value: unknown, path: string): string {
  if (typeof value !== 'string') fail(path, 'is not text');
  return value;
}

export function asId(value: unknown, path: string): string {
  const id = asText(value, path);
  // Ids become object keys, where a name like "__proto__" or "constructor" would corrupt the totals.
  if (!/^[\w-]{1,100}$/.test(id) || id in {}) fail(path, 'is not a valid id');
  return id;
}

export const checkText: Check = asText;
export const checkId: Check = asId;

export const checkInteger: Check = (value, path) => {
  if (!Number.isSafeInteger(value)) fail(path, 'is not a whole number');
};

export const checkTime: Check = (value, path) => {
  checkInteger(value, path);
  if (Number.isNaN(new Date(Number(value)).getTime())) fail(path, 'is not a time');
};

export const checkBoolean: Check = (value, path) => {
  if (typeof value !== 'boolean') fail(path, 'is not true or false');
};

export const checkCurrency: Check = (value, path) => {
  if (!/^[A-Z]{3}$/.test(asText(value, path))) fail(path, 'is not a currency code');
};

export const checkDate: Check = (value, path) => {
  const text = asText(value, path);
  const time = /^\d{4}-\d{2}-\d{2}$/.test(text) ? Date.parse(`${text}T00:00:00Z`) : NaN;
  if (Number.isNaN(time) || new Date(time).toISOString().slice(0, 10) !== text) fail(path, 'is not a date');
};

export const checkRate: Check = (value, path) => {
  if (!/^\s*\d{1,50}(\.\d{1,50})?\s*$/.test(asText(value, path))) fail(path, 'is not an exchange rate');
};

export function checkOptional(value: unknown, path: string, check: Check): void {
  if (value !== undefined) check(value, path);
}

export function checkList(value: unknown, path: string, check: Check): void {
  asList(value, path).forEach((item, index) => check(item, `${path}[${index}]`));
}

export function checkMap(value: unknown, path: string, checkKey: Check, checkValue: Check): void {
  for (const [key, item] of Object.entries(asRecord(value, path))) {
    checkKey(key, `${path} key`);
    checkValue(item, `${path}.${key}`);
  }
}
