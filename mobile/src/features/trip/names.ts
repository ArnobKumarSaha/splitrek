export function nameError(name: string, otherNames: string[]): string | undefined {
  const key = (text: string) => text.trim().toLocaleLowerCase();
  if (!name.trim()) return 'Enter a name';
  if (otherNames.some((other) => key(other) === key(name))) return 'This name is already used';
  return undefined;
}
