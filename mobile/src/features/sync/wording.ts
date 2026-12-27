const waiting = (pending: number) => (pending === 1 ? '1 change' : `${pending} changes`);

export const waitingText = (pending: number) => `${waiting(pending)} waiting to upload`;

export const notUploadedText = (pending: number) =>
  `${waiting(pending)} from this phone ${pending === 1 ? 'has' : 'have'} not been uploaded, so your friends will never see ${pending === 1 ? 'it' : 'them'}.`;

export function syncedText(syncedAt: number | null): string {
  if (syncedAt === null) return 'Not synced yet';
  const time = new Date(syncedAt);
  const isToday = time.toDateString() === new Date().toDateString();
  const clock = time.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  return isToday ? `Last synced at ${clock}` : `Last synced on ${time.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}, ${clock}`;
}
