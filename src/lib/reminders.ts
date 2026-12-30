import { addDays, addMonths } from 'date-fns';

export type Recurrence = 'none' | 'daily' | 'weekly' | 'biweekly' | 'monthly';

export type Reminder = {
  id: string;
  title: string;
  description?: string;
  plantId?: string;
  plantName?: string;
  dueDate: any; // Firestore Timestamp, or a Date just after it is added
  /** The first date of a repeating reminder. Later dates are counted from it. Set the first time it is ticked. */
  firstDue?: any;
  recurrence?: Recurrence;
  reminderType: 'water' | 'fertilize' | 'prune' | 'repot' | 'other';
  completed: boolean;
  notificationSent: boolean;
  createdAt: any;
  userEmail: string;
};

const asDate = (value: any) => new Date(value?.toDate?.() ?? value);

export function dueAt(reminder: Pick<Reminder, 'dueDate'>): Date {
  return asDate(reminder.dueDate);
}

/** The first date after `now` in a repeating schedule that started at `first`. */
export function nextDue(first: Date, recurrence: Recurrence | undefined, now = new Date()): Date | null {
  if (!recurrence || recurrence === 'none') return null;
  // Always step from the original date, so the 31st comes back after a short month.
  const step = (n: number) =>
    recurrence === 'monthly' ? addMonths(first, n) : addDays(first, n * { daily: 1, weekly: 7, biweekly: 14 }[recurrence]);
  let n = 1;
  while (step(n) <= now) n += 1;
  return step(n);
}

/**
 * What changes when someone ticks a reminder. A one-off reminder is marked done (or undone);
 * a repeating one moves to its next date and stays active.
 */
export function tickReminder(reminder: Reminder, now = new Date()): { changes: Partial<Reminder>; next: Date | null } {
  const due = dueAt(reminder);
  // Without the first date, a reminder for the 31st would stay on the 28th after February.
  const firstDue = reminder.firstDue ? asDate(reminder.firstDue) : due;
  const next = reminder.completed ? null : nextDue(firstDue, reminder.recurrence, due > now ? due : now);
  if (next) return { next, changes: { dueDate: next, firstDue, completed: false, notificationSent: false } };
  const completed = !reminder.completed;
  return { next: null, changes: { completed, notificationSent: completed || due <= now } };
}
