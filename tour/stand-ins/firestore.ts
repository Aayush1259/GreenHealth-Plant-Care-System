// The few Firestore calls the app makes, on a small table in memory. A reload starts again.
type Row = Record<string, any>;

export class Timestamp {
  constructor(private readonly ms: number) {}
  static fromDate = (date: Date) => new Timestamp(date.getTime());
  toDate = () => new Date(this.ms);
  toMillis = () => this.ms;
}
const DAY = 86_400_000;
const ago = (days: number) => new Timestamp(Date.now() - days * DAY);

const tables: Record<string, Map<string, Row>> = {
  users: new Map([['sample', { uid: 'sample', email: 'sam@example.com', displayName: 'Sam', photoURL: '', pushNotifications: true }]]),
  plants: new Map([
    ['fig', { userEmail: 'sam@example.com', name: 'Fiddle-leaf fig', species: 'Ficus lyrata', imageUrl: 'photos/1507746212228.jpg', createdAt: ago(20) }],
  ]),
  reminders: new Map([
    ['fig-water', { userEmail: 'sam@example.com', title: 'Water the fig', plantId: 'fig', plantName: 'Fiddle-leaf fig', dueDate: ago(0.1), recurrence: 'weekly', reminderType: 'water', completed: false, notificationSent: false, createdAt: ago(20) }],
  ]),
  userActivities: new Map([
    ['1', { userId: 'sample', type: 'garden_add', iconType: 'flower', title: 'Added Fiddle-leaf fig to garden', description: 'Species: Ficus lyrata', timestamp: ago(20) }],
  ]),
};
const table = (name: string) => (tables[name] ??= new Map());

let next = 1;
type Ref = { name: string; id: string };
type Query = { name: string; checks?: ((rows: [string, Row][]) => [string, Row][])[] };
const snapshot = (id: string, row?: Row) => ({ id, exists: () => row !== undefined, data: () => ({ ...row }) });
const time = (value: any) => value?.toMillis?.() ?? value;

export const collection = (_: unknown, name: string): Query => ({ name });
export const doc = (_: unknown, name: string, id: string): Ref => ({ name, id });
export const where = (field: string, _: string, value: unknown) => (rows: [string, Row][]) => rows.filter(([, row]) => row[field] === value);
export const orderBy = (field: string, way = 'asc') => (rows: [string, Row][]) =>
  [...rows].sort(([, a], [, b]) => (time(a[field]) - time(b[field])) * (way === 'desc' ? -1 : 1));
export const limit = (count: number) => (rows: [string, Row][]) => rows.slice(0, count);
export const query = (from: Query, ...checks: NonNullable<Query['checks']>): Query => ({ ...from, checks });
export const serverTimestamp = () => new Timestamp(Date.now());

export const getDocs = async ({ name, checks = [] }: Query) => ({
  docs: checks.reduce((rows, check) => check(rows), [...table(name)]).map(([id, row]) => snapshot(id, row)),
});
export const getDoc = async ({ name, id }: Ref) => snapshot(id, table(name).get(id));
export const addDoc = async ({ name }: Query, row: Row) => {
  const id = `new-${next++}`;
  table(name).set(id, row);
  return { id };
};
export const setDoc = async ({ name, id }: Ref, row: Row) => void table(name).set(id, row);
export const updateDoc = async ({ name, id }: Ref, changes: Row) => void table(name).set(id, { ...table(name).get(id), ...changes });
export const deleteDoc = async ({ name, id }: Ref) => void table(name).delete(id);
