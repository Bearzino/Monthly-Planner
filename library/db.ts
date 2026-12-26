import Dexie, { Table } from 'dexie';

export interface DayPlan {
  id?: number;
  day: number;
  date: string;
  dayOfWeek: string;
  slot_0400: string;
  slot_0415: string;
  slot_0515: string;
  slot_0530: string;
  slot_0615: string;
  slot_0645: string;
  slot_0800: string;
  slot_1800: string;
  slot_1900: string;
  slot_2000: string;
  slot_2030: string; // 20:30–21:00 Income Block
  slot_2100: string; // 21:00–21:30
  sleep: string;     // Sleep 21:30
  studyDone: boolean;
  gymDone: boolean;
  growthReDone: boolean;
  notes: string;
}

export interface Habit {
  id?: number;
  name: string;
  date: string;
  completed: boolean;
}

export interface HabitDay {
  id?: number;
  date: string;
  day: string;
  wake: boolean;
  study: boolean;
  work: boolean;
  gym: boolean;
  growthRe: boolean;
  water: boolean;
  noSpend: boolean;
  sleep: boolean;
  score: number;
  notes: string;
}

export interface FinanceEntry {
  id?: number;
  date: string;
  type: 'income' | 'expense';
  category: string;
  amount: number;
  note: string;
}

export interface WeeklyReview {
  id?: number;
  weekStart: string;
  wins: string;
  challenges: string;
  nextWeekFocus: string;
}

class PlannerDB extends Dexie {
  plans!: Table<DayPlan, number>;
  habits!: Table<Habit, number>;
  habitDays!: Table<HabitDay, number>;
  finances!: Table<FinanceEntry, number>;
  reviews!: Table<WeeklyReview, number>;

  constructor() {
    super('MasterPlannerDB');
    this.version(2).stores({
      plans: '++id, day, date',
      habits: '++id, date, name',
      habitDays: '++id, date',
      finances: '++id, date, type',
      reviews: '++id, weekStart',
    });
  }
}

export const db =
  typeof window !== 'undefined' ? new PlannerDB() : (null as unknown as PlannerDB);