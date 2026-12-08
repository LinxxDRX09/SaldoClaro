import { Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  CATEGORY_LABELS,
  EXPENSE_CATEGORIES,
  type FinanceCategory,
  type Movement,
  type MovementKind,
} from '../types/finance';
import { formatCOP, getMonthKey } from '../utils/finance';

interface MovementsListProps {
  movements: Movement[];
  monthKey: string;
  onDelete: (id: string) => void;
}

export function MovementsList({ movements, monthKey, onDelete }: MovementsListProps) {
  const [kindFilter, setKindFilter] = useState<'all' | MovementKind>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | FinanceCategory>('all');

  const filtered = useMemo(() => {
    return movements
      .filter((m) => getMonthKey(m.date) === monthKey)
      .filter((m) => (kindFilter === 'all' ? true : m.kind === kindFilter))
      .filter((m) => (categoryFilter === 'all' ? true : m.category === categoryFilter))
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
  }, [movements, monthKey, kindFilter, categoryFilter]);

  return (
    <section
      aria-label="Movimientos del mes"
      className="rounded-2xl bg-[#15191E] border border-white/[0.08] p-5 sm:p-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-semibold text-slate-100">
            Movimientos del mes
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            {filtered.length} {filtered.length === 1 ? 'movimiento' : 'movimientos'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#0D0F12] border border-white/[0.06]"
            role="group"
            aria-label="Filtrar por tipo"
          >
            {(
              [
                { value: 'all', label: 'Todos' },
                { value: 'gasto', label: 'Gastos' },
                { value: 'ingreso', label: 'Ingresos' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setKindFilter(opt.value)}
                className={`min-h-[36px] px-3 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  kindFilter === opt.value
                    ? 'bg-[#1C2128] text-emerald-400'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <select
            aria-label="Filtrar por categoría"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as 'all' | FinanceCategory)}
            className="min-h-[44px] pl-3 pr-8 rounded-xl bg-[#0D0F12] border border-white/[0.08] text-xs text-slate-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          >
            <option value="all">Todas las categorías</option>
            {EXPENSE_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {CATEGORY_LABELS[cat]}
              </option>
            ))}
            <option value="Ingreso">{CATEGORY_LABELS.Ingreso}</option>
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="mt-6 py-8 text-center border-t border-white/[0.06]">
          <p className="text-sm text-slate-400">
            No hay movimientos que coincidan con este filtro.
          </p>
        </div>
      ) : (
        <ul data-testid="movements-list" className="mt-4 divide-y divide-white/[0.06]">
          {filtered.map((item) => {
            const isIncome = item.kind === 'ingreso';
            const title = item.note || CATEGORY_LABELS[item.category] || item.category;

            return (
              <li
                key={item.id}
                className="py-3.5 flex items-center justify-between gap-3 min-h-[58px]"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-slate-100 truncate">{title}</p>
                  <p className="mt-0.5 text-xs text-slate-400 flex flex-wrap items-center gap-x-1.5">
                    <span>{CATEGORY_LABELS[item.category] ?? item.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.nature}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">{item.date}</span>
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <span
                    className={`text-sm sm:text-base font-semibold font-mono-tabular whitespace-nowrap ${
                      isIncome ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {isIncome ? '+' : '-'}
                    {formatCOP(item.amount)}
                  </span>

                  <button
                    type="button"
                    onClick={() => onDelete(item.id)}
                    aria-label={`Eliminar ${title}`}
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
