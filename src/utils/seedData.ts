import type { FixedExpenseItem, Movement } from '../types/finance';
import { getCurrentMonthKey } from './finance';

export function buildDefaultMovements(now: Date = new Date()): Movement[] {
  const month = getCurrentMonthKey(now);
  const baseTime = now.getTime();

  return [
    {
      id: 'seed-inc-1',
      kind: 'ingreso',
      amount: 4200000,
      category: 'Ingreso',
      nature: 'Fijo',
      date: `${month}-01`,
      note: 'Salario mensual neto',
      createdAt: baseTime - 600000,
      source: 'manual',
    },
    {
      id: 'seed-inc-2',
      kind: 'ingreso',
      amount: 450000,
      category: 'Ingreso',
      nature: 'Variable',
      date: `${month}-05`,
      note: 'Trabajo freelance fin de semana',
      createdAt: baseTime - 500000,
      source: 'manual',
    },
    {
      id: 'seed-exp-1',
      kind: 'gasto',
      amount: 1450000,
      category: 'Vivienda',
      nature: 'Fijo',
      date: `${month}-02`,
      note: 'Arriendo apartamento',
      createdAt: baseTime - 400000,
      source: 'fijo',
    },
    {
      id: 'seed-exp-2',
      kind: 'gasto',
      amount: 265000,
      category: 'Servicios',
      nature: 'Fijo',
      date: `${month}-04`,
      note: 'Energía, agua e internet',
      createdAt: baseTime - 300000,
      source: 'fijo',
    },
    {
      id: 'seed-exp-3',
      kind: 'gasto',
      amount: 480000,
      category: 'Alimentación',
      nature: 'Variable',
      date: `${month}-06`,
      note: 'Mercado quincenal supermercado',
      createdAt: baseTime - 200000,
      source: 'manual',
    },
    {
      id: 'seed-exp-4',
      kind: 'gasto',
      amount: 165000,
      category: 'Transporte',
      nature: 'Variable',
      date: `${month}-07`,
      note: 'Recarga TuLlave y viajes app',
      createdAt: baseTime - 100000,
      source: 'manual',
    },
    {
      id: 'seed-exp-5',
      kind: 'gasto',
      amount: 95000,
      category: 'Ocio',
      nature: 'Variable',
      date: `${month}-08`,
      note: 'Café y cine con amigos',
      createdAt: baseTime - 50000,
      source: 'manual',
    },
  ];
}

export function buildDefaultFixedExpenses(now: Date = new Date()): FixedExpenseItem[] {
  const month = getCurrentMonthKey(now);
  return [
    {
      id: 'fixed-1',
      name: 'Arriendo apartamento',
      amount: 1450000,
      category: 'Vivienda',
      dueDay: 5,
      paid: true,
      paidAt: `${month}-02`,
      linkedMovementId: 'seed-exp-1',
    },
    {
      id: 'fixed-2',
      name: 'Internet y telefonía móvil',
      amount: 115000,
      category: 'Servicios',
      dueDay: 10,
      paid: true,
      paidAt: `${month}-04`,
      linkedMovementId: 'seed-exp-2',
    },
    {
      id: 'fixed-3',
      name: 'Energía y acueducto',
      amount: 150000,
      category: 'Servicios',
      dueDay: 15,
      paid: false,
    },
    {
      id: 'fixed-4',
      name: 'Cuota crédito / tarjeta',
      amount: 380000,
      category: 'Deudas',
      dueDay: 18,
      paid: false,
    },
    {
      id: 'fixed-5',
      name: 'Aporte bolsillo de ahorro',
      amount: 600000,
      category: 'Ahorro',
      dueDay: 20,
      paid: false,
    },
  ];
}
