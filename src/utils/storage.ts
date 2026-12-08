import type { FixedExpenseItem, Movement } from '../types/finance';
import { buildDefaultFixedExpenses, buildDefaultMovements } from './seedData';

const STORAGE_KEYS = {
  movements: 'saldoclaro_movements_v1',
  fixed: 'saldoclaro_fixed_v1',
  goal: 'saldoclaro_goal_v1',
};

export interface PersistedFinanceState {
  movements: Movement[];
  fixedExpenses: FixedExpenseItem[];
  savingsGoalPercent: number;
}

export function loadFinanceState(): PersistedFinanceState {
  try {
    const rawMovements = localStorage.getItem(STORAGE_KEYS.movements);
    const rawFixed = localStorage.getItem(STORAGE_KEYS.fixed);
    const rawGoal = localStorage.getItem(STORAGE_KEYS.goal);

    const movements: Movement[] = rawMovements
      ? (JSON.parse(rawMovements) as Movement[])
      : buildDefaultMovements();

    const fixedExpenses: FixedExpenseItem[] = rawFixed
      ? (JSON.parse(rawFixed) as FixedExpenseItem[])
      : buildDefaultFixedExpenses();

    const parsedGoal = rawGoal ? Number(rawGoal) : 20;
    const savingsGoalPercent =
      Number.isFinite(parsedGoal) && parsedGoal >= 0 && parsedGoal <= 80 ? parsedGoal : 20;

    return {
      movements: Array.isArray(movements) ? movements : buildDefaultMovements(),
      fixedExpenses: Array.isArray(fixedExpenses) ? fixedExpenses : buildDefaultFixedExpenses(),
      savingsGoalPercent,
    };
  } catch {
    return {
      movements: buildDefaultMovements(),
      fixedExpenses: buildDefaultFixedExpenses(),
      savingsGoalPercent: 20,
    };
  }
}

export function saveMovements(movements: Movement[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.movements, JSON.stringify(movements));
  } catch {
    // Ignore storage quota issues safely
  }
}

export function saveFixedExpenses(items: FixedExpenseItem[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.fixed, JSON.stringify(items));
  } catch {
    // Ignore storage quota issues safely
  }
}

export function saveSavingsGoal(goalPercent: number): void {
  try {
    localStorage.setItem(STORAGE_KEYS.goal, String(goalPercent));
  } catch {
    // Ignore storage quota issues safely
  }
}
