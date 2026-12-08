import type { CategoryTotal } from '../types/finance';
import { formatCOP } from '../utils/finance';

interface CategoryBreakdownProps {
  categories: CategoryTotal[];
  totalExpenses: number;
}

export function CategoryBreakdown({ categories, totalExpenses }: CategoryBreakdownProps) {
  const nonZero = categories.filter((c) => c.total > 0);

  return (
    <section
      aria-label="Acumulado por categoría"
      className="rounded-2xl bg-[#15191E] border border-white/[0.08] p-5 sm:p-6"
    >
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="text-base sm:text-lg font-semibold text-slate-100">
          Gastos por categoría
        </h2>
        <span className="text-xs text-slate-400 font-mono-tabular">
          Total: {formatCOP(totalExpenses)}
        </span>
      </div>

      {nonZero.length === 0 ? (
        <p className="mt-4 text-sm text-slate-400">
          Aún no hay gastos registrados en este mes.
        </p>
      ) : (
        <div className="mt-4 space-y-3.5">
          {nonZero.map((cat) => (
            <div key={cat.category} className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-sm">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-medium text-slate-200 truncate">{cat.label}</span>
                  <span className="text-xs text-slate-500 whitespace-nowrap">
                    · {cat.count} {cat.count === 1 ? 'reg.' : 'regs.'}
                  </span>
                </div>
                <div className="flex items-center gap-2.5 shrink-0 font-mono-tabular">
                  <span className="text-xs text-slate-400">{cat.percentOfExpenses}%</span>
                  <span className="text-sm font-medium text-slate-100">
                    {formatCOP(cat.total)}
                  </span>
                </div>
              </div>
              <div className="h-2 w-full rounded-full bg-[#0D0F12] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    cat.category === 'Ahorro' ? 'bg-emerald-500' : 'bg-emerald-500/75'
                  }`}
                  style={{ width: `${Math.max(3, Math.min(100, cat.percentOfExpenses))}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
