import { describe, expect, it } from 'vitest';
import { dueAt, nextDue, tickReminder, type Reminder } from './reminders';
import { safeNext } from './auth-messages';

const now = new Date(2026, 11, 22, 12, 0);
const base: Reminder = {
  id: 'r1', title: 'Water', dueDate: new Date(2026, 11, 20, 9, 0), reminderType: 'water',
  completed: false, notificationSent: true, createdAt: null, userEmail: 'a@example.com',
};

describe('repeating reminders', () => {
  it('moves a weekly reminder to its next date and keeps it active', () => {
    const { changes, next } = tickReminder({ ...base, recurrence: 'weekly' }, now);
    expect(next).toEqual(new Date(2026, 11, 27, 9, 0));
    expect(changes).toMatchObject({ completed: false, notificationSent: false });
  });
  it('skips dates that were missed', () => {
    expect(nextDue(new Date(2026, 10, 1, 9, 0), 'daily', now)).toEqual(new Date(2026, 11, 23, 9, 0));
  });
  it('handles short months and returns to the 31st', () => {
    const jan31 = new Date(2027, 0, 31, 9, 0);
    expect(nextDue(jan31, 'monthly', new Date(2027, 1, 1))).toEqual(new Date(2027, 1, 28, 9, 0));
    expect(nextDue(jan31, 'monthly', new Date(2027, 2, 1))).toEqual(new Date(2027, 2, 31, 9, 0));
  });
  it('remembers the 31st when it is ticked month after month', () => {
    let reminder: Reminder = { ...base, dueDate: new Date(2027, 0, 31, 9, 0), recurrence: 'monthly' };
    const days = [];
    for (let i = 0; i < 5; i++) {
      const { changes, next } = tickReminder(reminder, dueAt(reminder));
      reminder = { ...reminder, ...changes };
      days.push([next!.getMonth() + 1, next!.getDate()]);
    }
    expect(days).toEqual([[2, 28], [3, 31], [4, 30], [5, 31], [6, 30]]);
  });
  it('moves on by one step when it is ticked early', () => {
    const early = { ...base, dueDate: new Date(2027, 1, 28, 9, 0), firstDue: new Date(2027, 0, 31, 9, 0), recurrence: 'monthly' as const };
    expect(tickReminder(early, new Date(2027, 1, 10)).next).toEqual(new Date(2027, 2, 31, 9, 0));
  });
  it('marks a one-off reminder done, and undone again', () => {
    expect(tickReminder(base, now).changes.completed).toBe(true);
    expect(tickReminder({ ...base, completed: true }, now).changes.completed).toBe(false);
  });
});

describe('page to open after login', () => {
  it('only allows pages of this app', () => {
    expect(safeNext('/garden')).toBe('/garden');
    for (const bad of ['//evil.example', 'https://evil.example', '/\\evil.example', '/login', '', null]) expect(safeNext(bad)).toBe('/');
  });
});
