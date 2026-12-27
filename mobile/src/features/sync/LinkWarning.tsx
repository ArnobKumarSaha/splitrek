import { Notice } from '@/features/balances/Notice';

export function LinkWarning() {
  return (
    <Notice
      heading="Share the link with your group only"
      text="Anyone who has it can read and change this trip. It is not possible to remove one person yet."
    />
  );
}
