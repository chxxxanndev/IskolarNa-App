import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { todayPH } from '@/lib/deadline';

/**
 * Today's date in the Philippines (yyyy-mm-dd). It updates when the app comes back to the foreground
 * and when midnight passes while the app is open, so scholarship deadlines close on time without
 * the student having to restart the app.
 */
export function useToday(): string {
  const [today, setToday] = useState(todayPH);

  useEffect(() => {
    const sync = () => setToday((prev) => (todayPH() === prev ? prev : todayPH()));
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') sync();
    });
    const timer = setInterval(sync, 60_000);
    return () => {
      sub.remove();
      clearInterval(timer);
    };
  }, []);

  return today;
}
