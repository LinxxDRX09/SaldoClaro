import {
  CATEGORY_LABELS,
  EXPENSE_CATEGORIES,
  type CategoryTotal,
  type FinanceCategory,
  type FixedChecklistStats,
  type FixedExpenseItem,
  type MonthlySummary,
  type Movement,
} from '../types/finance';

export function formatCOP(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  const absFormatted = Math.abs(safe)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return safe < 0 ? `-$${absFormatted}` : `$${absFormatted}`;
}

export function getMonthKey(dateStr: string): string {
  if (!dateStr || dateStr.length < 7) return '';
  return dateStr.slice(0, 7);
}

export function getTodayISO(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getCurrentMonthKey(now: Date = new Date()): string {
  return getTodayISO(now).slice(0, 7);
}

export function shiftMonthKey(monthKey: string, delta: number): string {
  const [yStr, mStr] = monthKey.split('-');
  const y = Number(yStr);
  const m = Number(mStr);
  if (!Number.isInteger(y) || !Number.isInteger(m)) return monthKey;
  const date = new Date(y, m - 1 + delta, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export function formatMonthLabel(monthKey: string): string {
  const [yStr, mStr] = monthKey.split('-');
  const y = Number(yStr);
  const m = Number(mStr);
  const months = [
    'Enero',
    'Febrero',
    'Marzo',
    'Abril',
    'Mayo',
    'Junio',
    'Julio',
    'Agosto',
    'Septiembre',
    'Octubre',
    'Noviembre',
    'Diciembre',
  ];
  if (!Number.isInteger(y) || !Number.isInteger(m) || m < 1 || m > 12) {
    return monthKey;
  }
  return `${months[m - 1]} ${y}`;
}

export function parseCOPInput(raw: string): number {
  const digitsOnly = raw.replace(/[^\d]/g, '');
  if (!digitsOnly) return 0;
  const parsed = Number.parseInt(digitsOnly, 10);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function calculateMonthlySummary(
  movements: Movement[],
  monthKey: string,
  savingsGoalPercent: number = 20,
): MonthlySummary {
  const monthMovements = movements.filter((m) => getMonthKey(m.date) === monthKey);

  let totalIncome = 0;
  let totalExpenses = 0;
  let realSpending = 0;
  let explicitSavings = 0;
  let fixedExpensesTotal = 0;
  let variableExpensesTotal = 0;

  const catMap = new Map<FinanceCategory, { total: number; count: number }>();
  for (const cat of EXPENSE_CATEGORIES) {
    catMap.set(cat, { total: 0, count: 0 });
  }

  for (const item of monthMovements) {
    const amt = Math.max(0, Math.round(item.amount));
    if (item.kind === 'ingreso') {
      totalIncome += amt;
    } else {
      totalExpenses += amt;
      if (item.category === 'Ahorro') {
        explicitSavings += amt;
      } else {
        realSpending += amt;
      }
      if (item.nature === 'Fijo') {
        fixedExpensesTotal += amt;
      } else {
        variableExpensesTotal += amt;
      }
      const prev = catMap.get(item.category) ?? { total: 0, count: 0 };
      catMap.set(item.category, {
        total: prev.total + amt,
        count: prev.count + 1,
      });
    }
  }

  const availableBalance = totalIncome - totalExpenses;
  // Savings rate includes unspent balance plus any explicit Ahorro transfers
  const effectiveSaved = totalIncome - realSpending;
  const rawSavingsPercent =
    totalIncome > 0 ? Math.round((effectiveSaved / totalIncome) * 1000) / 10 : 0;
  const savingsPercent = Math.max(-100, Math.min(100, rawSavingsPercent));

  const goalProgressPercent =
    savingsGoalPercent > 0
      ? Math.max(0, Math.min(100, Math.round((Math.max(0, savingsPercent) / savingsGoalPercent) * 100)))
      : 0;

  const categoryTotals: CategoryTotal[] = EXPENSE_CATEGORIES.map((category) => {
    const entry = catMap.get(category) ?? { total: 0, count: 0 };
    return {
      category,
      label: CATEGORY_LABELS[category],
      total: entry.total,
      percentOfExpenses:
        totalExpenses > 0 ? Math.round((entry.total / totalExpenses) * 1000) / 10 : 0,
      count: entry.count,
    };
  }).sort((a, b) => b.total - a.total);

  return {
    monthKey,
    totalIncome,
    totalExpenses,
    realSpending,
    explicitSavings,
    availableBalance,
    savingsPercent,
    savingsGoalPercent,
    goalProgressPercent,
    fixedExpensesTotal,
    variableExpensesTotal,
    categoryTotals,
  };
}

export function calculateFixedChecklistStats(items: FixedExpenseItem[]): FixedChecklistStats {
  const totalCount = items.length;
  let paidCount = 0;
  let totalAmount = 0;
  let paidAmount = 0;

  for (const item of items) {
    const amt = Math.max(0, Math.round(item.amount));
    totalAmount += amt;
    if (item.paid) {
      paidCount += 1;
      paidAmount += amt;
    }
  }

  const pendingCount = totalCount - paidCount;
  const pendingAmount = totalAmount - paidAmount;
  const completionPercent = totalCount > 0 ? Math.round((paidCount / totalCount) * 100) : 0;

  return {
    totalCount,
    paidCount,
    pendingCount,
    totalAmount,
    paidAmount,
    pendingAmount,
    completionPercent,
  };
}

export function resetFixedChecklistForNewMonth(items: FixedExpenseItem[]): FixedExpenseItem[] {
  return items.map((item) => ({
    ...item,
    paid: false,
    paidAt: undefined,
    linkedMovementId: undefined,
  }));
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  // Protect against spreadsheet formula injection
  const safe = /^[=+\-@]/.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function buildMovementsCSV(movements: Movement[]): string {
  const headers = [
    'Fecha',
    'Movimiento',
    'Categoría',
    'Tipo',
    'Monto (COP)',
    'Descripción',
  ];

  const sorted = [...movements].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);

  const rows = sorted.map((m) =>
    [
      escapeCsvCell(m.date),
      escapeCsvCell(m.kind === 'ingreso' ? 'Ingreso' : 'Gasto'),
      escapeCsvCell(CATEGORY_LABELS[m.category] ?? m.category),
      escapeCsvCell(m.nature),
      escapeCsvCell(Math.round(m.amount)),
      escapeCsvCell(m.note || ''),
    ].join(','),
  );

  // UTF-8 BOM for proper Spanish characters in Excel
  return `\uFEFF${[headers.map(escapeCsvCell).join(','), ...rows].join('\r\n')}`;
}
