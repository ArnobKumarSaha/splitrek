export const canShareLink = false;

export async function shareLink(): Promise<void> {
  throw new Error('Links can only be shared from the phone app. Copy the link instead.');
}
