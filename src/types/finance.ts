export type MovementKind = 'ingreso' | 'gasto';

export type ExpenseNature = 'Fijo' | 'Variable';

export type FinanceCategory =
  | 'Vivienda'
  | 'Alimentación'
  | 'Transporte'
  | 'Servicios'
  | 'Deudas'
  | 'Ahorro'
  | 'Ocio'
  | 'Ingreso';

export const EXPENSE_CATEGORIES: FinanceCategory[] = [
  'Vivienda',
  'Alimentación',
  'Transporte',
  'Servicios',
  'Deudas',
  'Ahorro',
  'Ocio',
];

export const CATEGORY_LABELS: Record<FinanceCategory, string> = {
  Vivienda: 'Vivienda',
  Alimentación: 'Alimentación',
  Transporte: 'Transporte',
  Servicios: 'Servicios',
  Deudas: 'Deudas',
  Ahorro: 'Ahorro',
  Ocio: 'Ocio / Hormiga',
  Ingreso: 'Ingreso / Salario',
};

export interface Movement {
  id: string;
  kind: MovementKind;
  amount: number;
  category: FinanceCategory;
  nature: ExpenseNature;
  date: string; // YYYY-MM-DD
  note: string;
  createdAt: number;
  source?: 'manual' | 'fijo' | 'asistente';
}

export interface FixedExpenseItem {
  id: string;
  name: string;
  amount: number;
  category: FinanceCategory;
  dueDay: number;
  paid: boolean;
  paidAt?: string; // YYYY-MM-DD
  linkedMovementId?: string;
}

export interface MonthlySummary {
  monthKey: string; // YYYY-MM
  totalIncome: number;
  totalExpenses: number;
  realSpending: number;
  explicitSavings: number;
  availableBalance: number;
  savingsPercent: number;
  savingsGoalPercent: number;
  goalProgressPercent: number;
  fixedExpensesTotal: number;
  variableExpensesTotal: number;
  categoryTotals: CategoryTotal[];
}

export interface CategoryTotal {
  category: FinanceCategory;
  label: string;
  total: number;
  percentOfExpenses: number;
  count: number;
}

export interface FixedChecklistStats {
  totalCount: number;
  paidCount: number;
  pendingCount: number;
  totalAmount: number;
  paidAmount: number;
  pendingAmount: number;
  completionPercent: number;
}

export interface AssistantExtraction {
  kind: MovementKind;
  date: string;
  amount: number;
  category: FinanceCategory;
  nature: ExpenseNature;
  description: string;
  confidenceNote?: string;
  transcript?: string;
}
