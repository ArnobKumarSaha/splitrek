import { useRef, useState } from 'react';

/** Stays busy after success, because the screen is about to close. */
export function useSubmit(onDone: () => void) {
  const isRunning = useRef(false);
  const [isBusy, setIsBusy] = useState(false);
  const [failure, setFailure] = useState('');

  const submit = async (failurePrefix: string, work: () => Promise<void>) => {
    if (isRunning.current) return;
    isRunning.current = true;
    setIsBusy(true);
    setFailure('');
    try {
      await work();
    } catch (cause) {
      setFailure(`${failurePrefix}: ${cause instanceof Error ? cause.message : String(cause)}`);
      isRunning.current = false;
      setIsBusy(false);
      return;
    }
    onDone();
  };
  return { submit, isBusy, failure };
}
