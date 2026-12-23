import { addDays, addMonths } from 'date-fns';

export type Recurrence = 'none' | 'daily' | 'weekly' | 'biweekly' | 'monthly';

export type Reminder = {
  id: string;
  title: string;
  description?: string;
  plantId?: string;
  plantName?: string;
  dueDate: any; // Firestore Timestamp, or a Date just after it is added
  recurrence?: Recurrence;
  reminderType: 'water' | 'fertilize' | 'prune' | 'repot' | 'other';
  completed: boolean;
  notificationSent: boolean;
  createdAt: any;
  userEmail: string;
};

export function dueAt(reminder: Pick<Reminder, 'dueDate'>): Date {
  return new Date(reminder.dueDate?.toDate?.() ?? reminder.dueDate);
}

/** The first date after `now` in a repeating schedule that started at `due`. */
export function nextDue(due: Date, recurrence: Recurrence | undefined, now = new Date()): Date | null {
  if (!recurrence || recurrence === 'none') return null;
  // Always step from the original date, so the 31st comes back after a short month.
  const step = (n: number) =>
    recurrence === 'monthly' ? addMonths(due, n) : addDays(due, n * { daily: 1, weekly: 7, biweekly: 14 }[recurrence]);
  let n = 1;
  while (step(n) <= now) n += 1;
  return step(n);
}

/**
 * What changes when someone ticks a reminder. A one-off reminder is marked done (or undone);
 * a repeating one moves to its next date and stays active.
 */
export function tickReminder(reminder: Reminder, now = new Date()): { changes: Partial<Reminder>; next: Date | null } {
  const next = reminder.completed ? null : nextDue(dueAt(reminder), reminder.recurrence, now);
  if (next) return { next, changes: { dueDate: next, completed: false, notificationSent: false } };
  const completed = !reminder.completed;
  return { next: null, changes: { completed, notificationSent: completed || dueAt(reminder) <= now } };
}
