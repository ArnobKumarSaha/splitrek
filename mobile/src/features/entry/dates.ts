const pad = (value: number, length = 2) => String(value).padStart(length, '0');

export function localToday(now = new Date()): string {
  return `${pad(now.getFullYear(), 4)}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function isValidDate(text: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const time = Date.parse(`${text}T00:00:00Z`);
  return !Number.isNaN(time) && new Date(time).toISOString().slice(0, 10) === text;
}

export function shiftDate(date: string, days: number): string {
  const shifted = new Date(`${date}T00:00:00Z`);
  shifted.setUTCDate(shifted.getUTCDate() + days);
  return shifted.toISOString().slice(0, 10);
}

const monthNames = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export const monthOf = (date: string) => date.slice(0, 7);
export const dayNumber = (date: string) => Number(date.slice(8));
export const monthTitle = (month: string) => `${monthNames[Number(month.slice(5)) - 1]} ${month.slice(0, 4)}`;

const weekdayOf = (date: string) => new Date(`${date}T00:00:00Z`).getUTCDay();

export const longDate = (date: string) => `${dayNames[weekdayOf(date)]}, ${dayNumber(date)} ${monthTitle(monthOf(date))}`;

export const shortDate = (date: string) => {
  const month = monthNames[Number(date.slice(5, 7)) - 1] ?? '';
  return `${dayNumber(date)} ${month.slice(0, 3)} ${date.slice(0, 4)}`;
};

export const weekdayLetters = (firstWeekday: number) =>
  dayNames.map((_, index) => (dayNames[(index + firstWeekday) % 7] ?? '').slice(0, 2));

export const shiftMonth = (month: string, months: number): string => {
  const shifted = new Date(`${month}-01T00:00:00Z`);
  shifted.setUTCMonth(shifted.getUTCMonth() + months);
  return monthOf(shifted.toISOString());
};

/** Weeks of a month, with null for the cells outside it. `firstWeekday` counts from 0 for Sunday. */
export function monthWeeks(month: string, firstWeekday: number): (string | null)[][] {
  const first = `${month}-01`;
  const cells: (string | null)[] = Array.from({ length: (weekdayOf(first) - firstWeekday + 7) % 7 }, () => null);
  for (let date = first; monthOf(date) === month; date = shiftDate(date, 1)) cells.push(date);
  while (cells.length % 7 !== 0) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, week) => cells.slice(week * 7, week * 7 + 7));
}
