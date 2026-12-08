import { ArrowDownLeft, ArrowUpRight, PiggyBank } from 'lucide-react';
import type { MonthlySummary } from '../types/finance';
import { formatCOP, formatMonthLabel } from '../utils/finance';

interface MonthlySummaryCardProps {
  summary: MonthlySummary;
  onGoalChange: (goalPercent: number) => void;
}

const GOAL_OPTIONS = [10, 20, 30];

export function MonthlySummaryCard({ summary, onGoalChange }: MonthlySummaryCardProps) {
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const clampedGoalProgress = Math.max(0, Math.min(100, summary.goalProgressPercent));
  const strokeOffset = circumference - (clampedGoalProgress / 100) * circumference;

  const isNegativeBalance = summary.availableBalance < 0;
  const goalMet = summary.savingsPercent >= summary.savingsGoalPercent && summary.totalIncome > 0;

  return (
    <section
      aria-label="Resumen mensual"
      className="rounded-2xl bg-[#15191E] border border-white/[0.08] p-5 sm:p-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <span>{formatMonthLabel(summary.monthKey)}</span>
            <span aria-hidden="true">·</span>
            <span>Meta de ahorro {summary.savingsGoalPercent}%</span>
          </div>

          <p className="mt-2 text-sm text-slate-400">Saldo disponible</p>
          <p
            data-testid="available-balance"
            className={`mt-1 text-3xl sm:text-4xl font-bold font-mono-tabular tracking-tight ${
              isNegativeBalance ? 'text-rose-400' : 'text-slate-50'
            }`}
          >
            {formatCOP(summary.availableBalance)}
          </p>

          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
            <span>Fijo: {formatCOP(summary.fixedExpensesTotal)}</span>
            <span aria-hidden="true">·</span>
            <span>Variable: {formatCOP(summary.variableExpensesTotal)}</span>
            {summary.explicitSavings > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-emerald-400">
                  Apartado ahorro: {formatCOP(summary.explicitSavings)}
                </span>
              </>
            )}
          </div>
        </div>

        {/* Savings Progress Ring */}
        <div className="flex items-center gap-4 sm:flex-col sm:items-end shrink-0">
          <div className="relative w-28 h-28 flex items-center justify-center">
            <svg
              className="w-28 h-28 -rotate-90"
              viewBox="0 0 104 104"
              role="img"
              aria-label={`Progreso de ahorro: ${summary.savingsPercent}% sobre meta del ${summary.savingsGoalPercent}%`}
            >
              <circle
                cx="52"
                cy="52"
                r={radius}
                fill="none"
                stroke="rgba(255,255,255,0.08)"
                strokeWidth="9"
              />
              <circle
                cx="52"
                cy="52"
                r={radius}
                fill="none"
                stroke={isNegativeBalance ? '#FB7185' : '#10B981'}
                strokeWidth="9"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeOffset}
                className="transition-[stroke-dashoffset] duration-300 ease-out"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span
                data-testid="savings-percent"
                className={`text-lg font-bold font-mono-tabular ${
                  isNegativeBalance ? 'text-rose-400' : 'text-emerald-400'
                }`}
              >
                {summary.savingsPercent}%
              </span>
              <span className="text-[11px] text-slate-400">ahorrado</span>
            </div>
          </div>

          <div className="flex flex-col items-start sm:items-end gap-1.5">
            <span className="text-xs text-slate-400 flex items-center gap-1.5">
              <PiggyBank className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
              {goalMet ? 'Meta alcanzada' : `Meta: ${summary.savingsGoalPercent}%`}
            </span>
            <div
              className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#0D0F12] border border-white/[0.06]"
              role="group"
              aria-label="Seleccionar meta de ahorro"
            >
              {GOAL_OPTIONS.map((pct) => (
                <button
                  key={pct}
                  type="button"
                  onClick={() => onGoalChange(pct)}
                  className={`min-h-[32px] px-2.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    summary.savingsGoalPercent === pct
                      ? 'bg-emerald-500 text-slate-950 font-semibold'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {pct}%
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Income vs Expenses Split */}
      <div className="mt-5 pt-4 border-t border-white/[0.07] grid grid-cols-2 gap-4">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-500/10 flex items-center justify-center shrink-0 mt-0.5">
            <ArrowDownLeft className="w-4 h-4 text-emerald-400" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-xs text-slate-400">Ingresos totales</p>
            <p
              data-testid="total-income"
              className="mt-0.5 text-base sm:text-lg font-semibold font-mono-tabular text-emerald-400 truncate"
            >
              {formatCOP(summary.totalIncome)}
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-rose-500/10 flex items-center justify-center shrink-0 mt-0.5">
            <ArrowUpRight className="w-4 h-4 text-rose-400" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-xs text-slate-400">Gastos totales</p>
            <p
              data-testid="total-expenses"
              className="mt-0.5 text-base sm:text-lg font-semibold font-mono-tabular text-rose-400 truncate"
            >
              {formatCOP(summary.totalExpenses)}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
