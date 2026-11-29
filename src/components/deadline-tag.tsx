import { Tag } from '@/components/list-ui';
import { useToday } from '@/hooks/use-today';
import { deadlineInfo, type DeadlineStatus } from '@/lib/deadline';

export const DEADLINE_TONE: Record<DeadlineStatus, 'blue' | 'red' | 'slate' | 'amber' | 'green'> = {
  open: 'green',
  closing: 'amber',
  urgent: 'red',
  today: 'red',
  closed: 'slate',
  none: 'blue',
};

/** A small badge ("12d left", "Closes today", "Closed") worked out from the admin's closing date. */
export function DeadlineTag({ deadline, long = false }: { deadline?: string | null; long?: boolean }) {
  const info = deadlineInfo(deadline, useToday());
  return <Tag label={long ? info.long : info.short} tone={DEADLINE_TONE[info.status]} />;
}
