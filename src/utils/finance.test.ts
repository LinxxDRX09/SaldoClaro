import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildMovementsCSV,
  calculateFixedChecklistStats,
  calculateMonthlySummary,
  formatCOP,
  formatMonthLabel,
  parseCOPInput,
  resetFixedChecklistForNewMonth,
  shiftMonthKey,
} from './finance';
import type { FixedExpenseItem, Movement } from '../types/finance';

test('formatCOP formats Colombian pesos cleanly without decimals', () => {
  assert.equal(formatCOP(1450000), '$1.450.000');
  assert.equal(formatCOP(0), '$0');
  assert.equal(formatCOP(-35000), '-$35.000');
  assert.equal(formatCOP(22500.4), '$22.500');
});

test('parseCOPInput extracts clean integer COP value from formatted text', () => {
  assert.equal(parseCOPInput('$ 1.250.000'), 1250000);
  assert.equal(parseCOPInput('45000'), 45000);
  assert.equal(parseCOPInput(''), 0);
});

test('calculateMonthlySummary computes income, expenses, balance, savings % and goal progress', () => {
  const movements: Movement[] = [
    {
      id: '1',
      kind: 'ingreso',
      amount: 4000000,
      category: 'Ingreso',
      nature: 'Fijo',
      date: '2026-12-01',
      note: 'Salario',
      createdAt: 1,
    },
    {
      id: '2',
      kind: 'gasto',
      amount: 1500000,
      category: 'Vivienda',
      nature: 'Fijo',
      date: '2026-12-02',
      note: 'Arriendo',
      createdAt: 2,
    },
    {
      id: '3',
      kind: 'gasto',
      amount: 500000,
      category: 'Alimentación',
      nature: 'Variable',
      date: '2026-12-04',
      note: 'Mercado',
      createdAt: 3,
    },
    {
      id: '4',
      kind: 'gasto',
      amount: 400000,
      category: 'Ahorro',
      nature: 'Fijo',
      date: '2026-12-05',
      note: 'Ahorro programado',
      createdAt: 4,
    },
    {
      id: '5',
      kind: 'gasto',
      amount: 999999,
      category: 'Ocio',
      nature: 'Variable',
      date: '2026-11-28',
      note: 'Mes anterior (no debe sumar)',
      createdAt: 5,
    },
  ];

  const summary = calculateMonthlySummary(movements, '2026-12', 20);
  assert.equal(summary.totalIncome, 4000000);
  assert.equal(summary.totalExpenses, 2400000);
  assert.equal(summary.realSpending, 2000000);
  assert.equal(summary.explicitSavings, 400000);
  assert.equal(summary.availableBalance, 1600000);
  assert.equal(summary.savingsPercent, 50);
  assert.equal(summary.goalProgressPercent, 100);
  assert.equal(summary.fixedExpensesTotal, 1900000);
  assert.equal(summary.variableExpensesTotal, 500000);
  assert.equal(summary.categoryTotals[0].category, 'Vivienda');
  assert.equal(summary.categoryTotals[0].total, 1500000);
});

test('fixed expenses checklist stats and month reset work correctly', () => {
  const items: FixedExpenseItem[] = [
    { id: 'f1', name: 'Arriendo', amount: 1400000, category: 'Vivienda', dueDay: 5, paid: true, paidAt: '2026-12-02' },
    { id: 'f2', name: 'Internet', amount: 100000, category: 'Servicios', dueDay: 10, paid: false },
    { id: 'f3', name: 'Energía', amount: 150000, category: 'Servicios', dueDay: 15, paid: true, paidAt: '2026-12-04' },
  ];

  const stats = calculateFixedChecklistStats(items);
  assert.equal(stats.totalCount, 3);
  assert.equal(stats.paidCount, 2);
  assert.equal(stats.pendingCount, 1);
  assert.equal(stats.totalAmount, 1650000);
  assert.equal(stats.paidAmount, 1550000);
  assert.equal(stats.pendingAmount, 100000);
  assert.equal(stats.completionPercent, 67);

  const reset = resetFixedChecklistForNewMonth(items);
  assert.equal(reset.every((i) => !i.paid && i.paidAt === undefined), true);
  assert.equal(calculateFixedChecklistStats(reset).paidCount, 0);
});

test('month shifting and label formatting work across year boundaries', () => {
  assert.equal(shiftMonthKey('2026-12', 1), '2027-01');
  assert.equal(shiftMonthKey('2026-01', -1), '2025-12');
  assert.equal(formatMonthLabel('2026-12'), 'Diciembre 2026');
});

test('buildMovementsCSV escapes quotes, commas, and adds UTF-8 BOM', () => {
  const csv = buildMovementsCSV([
    {
      id: 'm1',
      kind: 'gasto',
      amount: 28500,
      category: 'Alimentación',
      nature: 'Variable',
      date: '2026-12-08',
      note: 'Almuerzo, "corrientazo"',
      createdAt: 10,
    },
  ]);

  assert.ok(csv.startsWith('\uFEFF'));
  assert.ok(csv.includes('Fecha,Movimiento,Categoría,Tipo,Monto (COP),Descripción'));
  assert.ok(csv.includes('2026-12-08,Gasto,Alimentación,Variable,28500,"Almuerzo, ""corrientazo"""'));
});
