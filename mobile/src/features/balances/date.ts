const twoDigits = (value: number) => String(value).padStart(2, '0');

export const localDate = (date: Date) =>
  `${date.getFullYear()}-${twoDigits(date.getMonth() + 1)}-${twoDigits(date.getDate())}`;
