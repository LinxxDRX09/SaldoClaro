import { Check, Plus } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import {
  CATEGORY_LABELS,
  EXPENSE_CATEGORIES,
  type ExpenseNature,
  type FinanceCategory,
  type Movement,
  type MovementKind,
} from '../types/finance';
import { formatCOP, getTodayISO, parseCOPInput } from '../utils/finance';

interface QuickEntryFormProps {
  defaultMonthKey: string;
  onAddMovement: (movement: Omit<Movement, 'id' | 'createdAt'>) => void;
}

const QUICK_CHIPS = [10000, 20000, 50000, 100000];

export function QuickEntryForm({ defaultMonthKey, onAddMovement }: QuickEntryFormProps) {
  const today = getTodayISO();
  const initialDate = today.startsWith(defaultMonthKey) ? today : `${defaultMonthKey}-01`;

  const [kind, setKind] = useState<MovementKind>('gasto');
  const [rawAmount, setRawAmount] = useState('');
  const [category, setCategory] = useState<FinanceCategory>('Alimentación');
  const [nature, setNature] = useState<ExpenseNature>('Variable');
  const [date, setDate] = useState(initialDate);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);

  const numericAmount = parseCOPInput(rawAmount);

  const handleKindChange = (nextKind: MovementKind) => {
    setKind(nextKind);
    setError('');
    if (nextKind === 'ingreso') {
      setCategory('Ingreso');
    } else if (category === 'Ingreso') {
      setCategory('Alimentación');
    }
  };

  const handleQuickChip = (delta: number) => {
    const next = numericAmount + delta;
    setRawAmount(String(next));
    setError('');
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (numericAmount <= 0) {
      setError('Ingresa un monto mayor a $0 COP.');
      return;
    }
    if (!date) {
      setError('Selecciona la fecha del movimiento.');
      return;
    }

    onAddMovement({
      kind,
      amount: numericAmount,
      category,
      nature,
      date,
      note: note.trim(),
      source: 'manual',
    });

    setRawAmount('');
    setNote('');
    setError('');
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2000);
  };

  return (
    <form
      onSubmit={handleSubmit}
      aria-label="Registro rápido de movimientos"
      className="rounded-2xl bg-[#15191E] border border-white/[0.08] p-5 sm:p-6 space-y-5"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base sm:text-lg font-semibold text-slate-100">
          Registro rápido
        </h2>
        {savedNotice && (
          <span className="text-xs font-medium text-emerald-400 flex items-center gap-1">
            <Check className="w-3.5 h-3.5" aria-hidden="true" />
            Guardado
          </span>
        )}
      </div>

      {/* Ingreso / Gasto Segmented Switch */}
      <div
        className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#0D0F12] border border-white/[0.06]"
        role="group"
        aria-label="Tipo de movimiento"
      >
        <button
          type="button"
          onClick={() => handleKindChange('gasto')}
          className={`min-h-[48px] rounded-lg text-sm font-semibold transition-colors ${
            kind === 'gasto'
              ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          Gasto
        </button>
        <button
          type="button"
          onClick={() => handleKindChange('ingreso')}
          className={`min-h-[48px] rounded-lg text-sm font-semibold transition-colors ${
            kind === 'ingreso'
              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          Ingreso
        </button>
      </div>

      {/* Amount Input */}
      <div>
        <div className="flex items-baseline justify-between">
          <label htmlFor="quick-amount" className="text-xs font-medium text-slate-300">
            Monto en COP
          </label>
          <span className="text-xs text-slate-400 font-mono-tabular">
            {numericAmount > 0 ? formatCOP(numericAmount) : '$0'}
          </span>
        </div>
        <div className="mt-1.5 relative">
          <span
            aria-hidden="true"
            className="absolute left-4 top-1/2 -translate-y-1/2 text-lg font-mono-tabular text-slate-400"
          >
            $
          </span>
          <input
            id="quick-amount"
            type="text"
            inputMode="numeric"
            placeholder="0"
            value={rawAmount}
            onChange={(e) => {
              setRawAmount(e.target.value.replace(/[^\d]/g, ''));
              setError('');
            }}
            className="w-full min-h-[54px] pl-9 pr-4 rounded-xl bg-[#0D0F12] border border-white/[0.1] text-2xl font-bold font-mono-tabular text-slate-50 placeholder:text-slate-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          />
        </div>

        {/* Thumb-friendly quick amount buttons */}
        <div className="mt-2.5 grid grid-cols-4 gap-2">
          {QUICK_CHIPS.map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => handleQuickChip(chip)}
              className="min-h-[44px] rounded-xl bg-[#1C2128] hover:bg-[#242B35] border border-white/[0.06] text-xs font-mono-tabular font-medium text-slate-200 active:scale-[0.98] transition-all whitespace-nowrap"
            >
              +{chip / 1000}k
            </button>
          ))}
        </div>
      </div>

      {/* Category Grid */}
      <div>
        <span className="block text-xs font-medium text-slate-300 mb-2">Categoría</span>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {(kind === 'ingreso'
            ? (['Ingreso', 'Ahorro', ...EXPENSE_CATEGORIES.filter((c) => c !== 'Ahorro')] as FinanceCategory[])
            : EXPENSE_CATEGORIES
          ).map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`min-h-[44px] px-3 rounded-xl text-xs font-medium border transition-colors text-left truncate ${
                  active
                    ? 'bg-emerald-500/15 border-emerald-500 text-emerald-300 font-semibold'
                    : 'bg-[#0D0F12] border-white/[0.08] text-slate-300 hover:border-white/20'
                }`}
              >
                {CATEGORY_LABELS[cat]}
              </button>
            );
          })}
        </div>
      </div>

      {/* Fijo / Variable & Date */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <span className="block text-xs font-medium text-slate-300 mb-1.5">Tipo</span>
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#0D0F12] border border-white/[0.08]">
            {(['Variable', 'Fijo'] as const).map((nat) => (
              <button
                key={nat}
                type="button"
                onClick={() => setNature(nat)}
                className={`min-h-[40px] rounded-lg text-xs font-medium transition-colors ${
                  nature === nat
                    ? 'bg-[#1C2128] text-slate-100'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {nat}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label htmlFor="quick-date" className="block text-xs font-medium text-slate-300 mb-1.5">
            Fecha
          </label>
          <input
            id="quick-date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full min-h-[48px] px-3 rounded-xl bg-[#0D0F12] border border-white/[0.08] text-sm font-mono-tabular text-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          />
        </div>
      </div>

      {/* Short Note */}
      <div>
        <label htmlFor="quick-note" className="block text-xs font-medium text-slate-300 mb-1.5">
          Nota corta
        </label>
        <input
          id="quick-note"
          type="text"
          maxLength={80}
          placeholder={kind === 'gasto' ? 'Ej. Almuerzo ejecutivo o mercado' : 'Ej. Pago quincena'}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          className="w-full min-h-[48px] px-3.5 rounded-xl bg-[#0D0F12] border border-white/[0.08] text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
        />
      </div>

      {error && (
        <p role="alert" className="text-xs font-medium text-rose-400">
          {error}
        </p>
      )}

      <button
        type="submit"
        className="w-full min-h-[52px] rounded-xl bg-emerald-500 hover:bg-emerald-400 active:scale-[0.99] text-slate-950 font-semibold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
      >
        <Plus className="w-4 h-4" aria-hidden="true" />
        Guardar movimiento
      </button>
    </form>
  );
}
