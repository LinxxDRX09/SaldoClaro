import { Check, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import {
  CATEGORY_LABELS,
  EXPENSE_CATEGORIES,
  type FinanceCategory,
  type FixedExpenseItem,
} from '../types/finance';
import { calculateFixedChecklistStats, formatCOP, parseCOPInput } from '../utils/finance';

interface FixedChecklistProps {
  items: FixedExpenseItem[];
  onTogglePaid: (id: string) => void;
  onResetMonth: () => void;
  onAddFixedItem: (item: Omit<FixedExpenseItem, 'id' | 'paid'>) => void;
  onDeleteFixedItem: (id: string) => void;
}

export function FixedChecklist({
  items,
  onTogglePaid,
  onResetMonth,
  onAddFixedItem,
  onDeleteFixedItem,
}: FixedChecklistProps) {
  const [confirmReset, setConfirmReset] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [name, setName] = useState('');
  const [rawAmount, setRawAmount] = useState('');
  const [category, setCategory] = useState<FinanceCategory>('Servicios');
  const [dueDay, setDueDay] = useState('15');
  const [formError, setFormError] = useState('');

  const stats = calculateFixedChecklistStats(items);

  const handleAddSubmit = (e: FormEvent) => {
    e.preventDefault();
    const parsedAmount = parseCOPInput(rawAmount);
    const parsedDay = Math.max(1, Math.min(31, Number.parseInt(dueDay, 10) || 1));

    if (!name.trim()) {
      setFormError('Escribe el nombre del gasto fijo.');
      return;
    }
    if (parsedAmount <= 0) {
      setFormError('Ingresa un monto mayor a $0 COP.');
      return;
    }

    onAddFixedItem({
      name: name.trim(),
      amount: parsedAmount,
      category,
      dueDay: parsedDay,
    });

    setName('');
    setRawAmount('');
    setDueDay('15');
    setFormError('');
    setShowAddForm(false);
  };

  return (
    <section
      aria-label="Checklist de gastos fijos mensuales"
      className="rounded-2xl bg-[#15191E] border border-white/[0.08] p-5 sm:p-6 space-y-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-semibold text-slate-100">
            Gastos fijos del mes
          </h2>
          <p data-testid="fixed-paid-counter" className="mt-1 text-sm text-slate-300">
            <span className="font-mono-tabular font-semibold text-emerald-400">
              {stats.paidCount} de {stats.totalCount} pagados
            </span>
            <span className="text-slate-500 mx-1.5">·</span>
            <span className="text-xs text-slate-400 font-mono-tabular">
              Pendiente: {formatCOP(stats.pendingAmount)}
            </span>
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowAddForm((prev) => !prev)}
            className="min-h-[44px] px-3.5 rounded-xl bg-[#1C2128] hover:bg-[#242B35] border border-white/[0.08] text-xs font-medium text-slate-200 flex items-center gap-1.5 whitespace-nowrap"
          >
            <Plus className="w-4 h-4 text-emerald-400" aria-hidden="true" />
            Nuevo fijo
          </button>

          {confirmReset ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  onResetMonth();
                  setConfirmReset(false);
                }}
                className="min-h-[44px] px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold whitespace-nowrap"
              >
                Confirmar reinicio
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="min-h-[44px] px-3 rounded-xl bg-[#0D0F12] border border-white/[0.08] text-xs text-slate-300 whitespace-nowrap"
              >
                Cancelar
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="min-h-[44px] px-3.5 rounded-xl bg-[#0D0F12] hover:bg-[#1C2128] border border-white/[0.08] text-xs font-medium text-slate-300 flex items-center gap-1.5 whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Reiniciar mes
            </button>
          )}
        </div>
      </div>

      {/* Progress Bar */}
      <div className="space-y-1.5">
        <div className="h-2.5 w-full rounded-full bg-[#0D0F12] overflow-hidden">
          <div
            className="h-full rounded-full bg-emerald-500 transition-all duration-300"
            style={{ width: `${stats.completionPercent}%` }}
          />
        </div>
        <div className="flex justify-between text-xs text-slate-400 font-mono-tabular">
          <span>Pagado: {formatCOP(stats.paidAmount)}</span>
          <span>Total mes: {formatCOP(stats.totalAmount)}</span>
        </div>
      </div>

      {/* Add Fixed Item Form */}
      {showAddForm && (
        <form
          onSubmit={handleAddSubmit}
          className="p-4 rounded-xl bg-[#0D0F12] border border-white/[0.08] space-y-3"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="fixed-name" className="block text-xs text-slate-400 mb-1">
                Nombre del pago
              </label>
              <input
                id="fixed-name"
                type="text"
                placeholder="Ej. Administración"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setFormError('');
                }}
                className="w-full min-h-[44px] px-3 rounded-lg bg-[#15191E] border border-white/[0.08] text-sm text-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
              />
            </div>

            <div>
              <label htmlFor="fixed-amount" className="block text-xs text-slate-400 mb-1">
                Valor mensual (COP)
              </label>
              <input
                id="fixed-amount"
                type="text"
                inputMode="numeric"
                placeholder="250000"
                value={rawAmount}
                onChange={(e) => {
                  setRawAmount(e.target.value.replace(/[^\d]/g, ''));
                  setFormError('');
                }}
                className="w-full min-h-[44px] px-3 rounded-lg bg-[#15191E] border border-white/[0.08] text-sm font-mono-tabular text-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="fixed-cat" className="block text-xs text-slate-400 mb-1">
                Categoría
              </label>
              <select
                id="fixed-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as FinanceCategory)}
                className="w-full min-h-[44px] pl-3 pr-8 rounded-lg bg-[#15191E] border border-white/[0.08] text-sm text-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
              >
                {EXPENSE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {CATEGORY_LABELS[cat]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="fixed-day" className="block text-xs text-slate-400 mb-1">
                Día límite
              </label>
              <input
                id="fixed-day"
                type="number"
                min={1}
                max={31}
                value={dueDay}
                onChange={(e) => setDueDay(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-lg bg-[#15191E] border border-white/[0.08] text-sm font-mono-tabular text-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
              />
            </div>
          </div>

          {formError && (
            <p role="alert" className="text-xs text-rose-400">
              {formError}
            </p>
          )}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="min-h-[44px] px-4 rounded-lg text-xs text-slate-400 hover:text-slate-200"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-4 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold"
            >
              Agregar pago fijo
            </button>
          </div>
        </form>
      )}

      {/* Checklist Rows */}
      {items.length === 0 ? (
        <p className="py-6 text-center text-sm text-slate-400 border-t border-white/[0.06]">
          No tienes gastos fijos configurados. Agrega uno con el botón "Nuevo fijo".
        </p>
      ) : (
        <ul data-testid="fixed-checklist" className="divide-y divide-white/[0.06]">
          {items.map((item) => (
            <li
              key={item.id}
              className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="min-w-0 flex-1">
                <p
                  className={`text-sm font-medium ${
                    item.paid ? 'line-through text-slate-400' : 'text-slate-100'
                  }`}
                >
                  {item.name}
                </p>
                <p className="mt-0.5 text-xs text-slate-400 flex flex-wrap items-center gap-x-1.5">
                  <span>{CATEGORY_LABELS[item.category] ?? item.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>Día {item.dueDay}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular text-slate-200">
                    {formatCOP(item.amount)}
                  </span>
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onTogglePaid(item.id)}
                  aria-pressed={item.paid}
                  aria-label={`${item.paid ? 'Desmarcar' : 'Marcar como'} pagado ${item.name}`}
                  className={`min-h-[44px] px-4 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                    item.paid
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                      : 'bg-[#1C2128] hover:bg-emerald-500 hover:text-slate-950 text-slate-100 border border-white/[0.1]'
                  }`}
                >
                  <Check className="w-4 h-4" aria-hidden="true" />
                  {item.paid ? 'Pagado' : 'Marcar pagado'}
                </button>

                <button
                  type="button"
                  onClick={() => onDeleteFixedItem(item.id)}
                  aria-label={`Eliminar gasto fijo ${item.name}`}
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
