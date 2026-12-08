import {
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Download,
  LayoutDashboard,
  PlusCircle,
  Sparkles,
  Trash,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { AssistantPanel } from './components/AssistantPanel';
import { CategoryBreakdown } from './components/CategoryBreakdown';
import { FixedChecklist } from './components/FixedChecklist';
import { MonthlySummaryCard } from './components/MonthlySummaryCard';
import { MovementsList } from './components/MovementsList';
import { QuickEntryForm } from './components/QuickEntryForm';
import type { FixedExpenseItem, Movement } from './types/finance';
import {
  buildMovementsCSV,
  calculateMonthlySummary,
  formatMonthLabel,
  getCurrentMonthKey,
  getTodayISO,
  resetFixedChecklistForNewMonth,
  shiftMonthKey,
} from './utils/finance';
import {
  loadFinanceState,
  saveFixedExpenses,
  saveMovements,
  saveSavingsGoal,
} from './utils/storage';

type MobileTab = 'resumen' | 'registrar' | 'fijos' | 'asistente';
type DesktopSideTab = 'registrar' | 'fijos' | 'asistente';

function useIsDesktop(): boolean {
  const [isDesktop, setIsDesktop] = useState<boolean>(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return true;
    }
    return window.matchMedia('(min-width: 1024px)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(min-width: 1024px)');
    const onChange = () => setIsDesktop(mq.matches);
    onChange();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return isDesktop;
}

function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export default function App() {
  const isDesktop = useIsDesktop();
  const initialState = useMemo(() => loadFinanceState(), []);

  const [movements, setMovements] = useState<Movement[]>(initialState.movements);
  const [fixedExpenses, setFixedExpenses] = useState<FixedExpenseItem[]>(
    initialState.fixedExpenses,
  );
  const [savingsGoalPercent, setSavingsGoalPercent] = useState<number>(
    initialState.savingsGoalPercent,
  );

  const [activeMonth, setActiveMonth] = useState<string>(() => getCurrentMonthKey());
  const [mobileTab, setMobileTab] = useState<MobileTab>('resumen');
  const [desktopSideTab, setDesktopSideTab] = useState<DesktopSideTab>('registrar');
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  useEffect(() => {
    saveMovements(movements);
  }, [movements]);

  useEffect(() => {
    saveFixedExpenses(fixedExpenses);
  }, [fixedExpenses]);

  useEffect(() => {
    saveSavingsGoal(savingsGoalPercent);
  }, [savingsGoalPercent]);

  const summary = useMemo(
    () => calculateMonthlySummary(movements, activeMonth, savingsGoalPercent),
    [movements, activeMonth, savingsGoalPercent],
  );

  const handleAddMovement = (draft: Omit<Movement, 'id' | 'createdAt'>) => {
    const next: Movement = {
      ...draft,
      id: generateId('mov'),
      createdAt: Date.now(),
    };
    setMovements((prev) => [next, ...prev]);
    const itemMonth = draft.date.slice(0, 7);
    if (itemMonth && itemMonth !== activeMonth) {
      setActiveMonth(itemMonth);
    }
  };

  const handleDeleteMovement = (id: string) => {
    setMovements((prev) => prev.filter((m) => m.id !== id));
    setFixedExpenses((prev) =>
      prev.map((item) =>
        item.linkedMovementId === id
          ? { ...item, paid: false, paidAt: undefined, linkedMovementId: undefined }
          : item,
      ),
    );
  };

  const handleToggleFixedPaid = (id: string) => {
    const target = fixedExpenses.find((f) => f.id === id);
    if (!target) return;

    if (!target.paid) {
      const today = getTodayISO();
      const movementDate = today.startsWith(activeMonth) ? today : `${activeMonth}-01`;
      const linkedId = generateId('fixmov');
      const newMovement: Movement = {
        id: linkedId,
        kind: 'gasto',
        amount: target.amount,
        category: target.category,
        nature: 'Fijo',
        date: movementDate,
        note: target.name,
        createdAt: Date.now(),
        source: 'fijo',
      };
      setMovements((prev) => [newMovement, ...prev]);
      setFixedExpenses((prev) =>
        prev.map((item) =>
          item.id === id
            ? { ...item, paid: true, paidAt: movementDate, linkedMovementId: linkedId }
            : item,
        ),
      );
    } else {
      if (target.linkedMovementId) {
        setMovements((prev) => prev.filter((m) => m.id !== target.linkedMovementId));
      }
      setFixedExpenses((prev) =>
        prev.map((item) =>
          item.id === id
            ? { ...item, paid: false, paidAt: undefined, linkedMovementId: undefined }
            : item,
        ),
      );
    }
  };

  const handleResetFixedMonth = () => {
    setFixedExpenses((prev) => resetFixedChecklistForNewMonth(prev));
  };

  const handleAddFixedItem = (item: Omit<FixedExpenseItem, 'id' | 'paid'>) => {
    const next: FixedExpenseItem = {
      ...item,
      id: generateId('fixed'),
      paid: false,
    };
    setFixedExpenses((prev) => [...prev, next]);
  };

  const handleDeleteFixedItem = (id: string) => {
    setFixedExpenses((prev) => prev.filter((item) => item.id !== id));
  };

  const handleExportCSV = () => {
    const csvContent = buildMovementsCSV(movements);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `saldoclaro-respaldo-${activeMonth}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleClearExamples = () => {
    setMovements([]);
    setFixedExpenses((prev) => resetFixedChecklistForNewMonth(prev));
    setConfirmClearAll(false);
  };

  const monthLabel = formatMonthLabel(activeMonth);

  return (
    <div className="min-h-screen bg-[#0D0F12] text-slate-100 flex flex-col">
      {/* Top Bar: Compact on mobile (48px), clean 3-zone contract on desktop */}
      <header className="sticky top-0 z-30 h-12 lg:h-16 bg-[#0D0F12]/90 backdrop-blur-md border-b border-white/[0.08]">
        <div className="max-w-7xl mx-auto h-full px-3.5 sm:px-4 lg:px-6 flex items-center justify-between gap-2 sm:gap-4 lg:gap-8">
          {/* Zone 1: Brand Wordmark */}
          <a
            href="#top"
            className="font-display text-base lg:text-lg font-bold tracking-tight text-slate-50 whitespace-nowrap shrink-0"
          >
            Saldo<span className="text-emerald-400">Claro</span>
          </a>

          {/* Zone 2: Month Selector (Center) */}
          <nav
            aria-label="Navegación de mes"
            className="flex items-center gap-0.5 sm:gap-1 lg:gap-2"
          >
            <button
              type="button"
              onClick={() => setActiveMonth((m) => shiftMonthKey(m, -1))}
              aria-label="Mes anterior"
              className="min-h-[40px] min-w-[36px] sm:min-w-[40px] flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-100 hover:bg-white/[0.05] transition-colors"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            </button>
            <span
              data-testid="active-month-label"
              className="text-xs lg:text-sm font-medium text-slate-200 min-w-[94px] lg:min-w-[130px] text-center whitespace-nowrap"
            >
              {monthLabel}
            </span>
            <button
              type="button"
              onClick={() => setActiveMonth((m) => shiftMonthKey(m, 1))}
              aria-label="Mes siguiente"
              className="min-h-[40px] min-w-[36px] sm:min-w-[40px] flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-100 hover:bg-white/[0.05] transition-colors"
            >
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </nav>

          {/* Zone 3: Primary Export Action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleExportCSV}
              aria-label="Descargar respaldo en CSV"
              className="min-h-[38px] lg:min-h-[40px] px-2.5 sm:px-3 lg:px-4 rounded-xl bg-[#15191E] hover:bg-[#1C2128] border border-white/[0.1] text-xs font-medium text-slate-100 flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
              <span className="hidden sm:inline">Descargar CSV</span>
              <span className="sm:hidden">CSV</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main id="top" className="flex-1 max-w-7xl w-full mx-auto px-4 lg:px-6 pt-4 pb-24 lg:py-6">
        {isDesktop ? (
          <div className="grid grid-cols-12 gap-6 items-start">
            <div className="col-span-7 space-y-6">
              <MonthlySummaryCard summary={summary} onGoalChange={setSavingsGoalPercent} />
              <CategoryBreakdown
                categories={summary.categoryTotals}
                totalExpenses={summary.totalExpenses}
              />
              <MovementsList
                movements={movements}
                monthKey={activeMonth}
                onDelete={handleDeleteMovement}
              />
            </div>

            <div className="col-span-5 space-y-4 sticky top-22">
              <div
                className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-[#15191E] border border-white/[0.08]"
                role="tablist"
                aria-label="Herramientas de registro"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={desktopSideTab === 'registrar'}
                  onClick={() => setDesktopSideTab('registrar')}
                  className={`min-h-[44px] px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                    desktopSideTab === 'registrar'
                      ? 'bg-emerald-500 text-slate-950'
                      : 'text-slate-300 hover:text-slate-100'
                  }`}
                >
                  <PlusCircle className="w-4 h-4" aria-hidden="true" />
                  Registrar
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={desktopSideTab === 'fijos'}
                  onClick={() => setDesktopSideTab('fijos')}
                  className={`min-h-[44px] px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                    desktopSideTab === 'fijos'
                      ? 'bg-emerald-500 text-slate-950'
                      : 'text-slate-300 hover:text-slate-100'
                  }`}
                >
                  <CheckSquare className="w-4 h-4" aria-hidden="true" />
                  Fijos
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={desktopSideTab === 'asistente'}
                  onClick={() => setDesktopSideTab('asistente')}
                  className={`min-h-[44px] px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                    desktopSideTab === 'asistente'
                      ? 'bg-emerald-500 text-slate-950'
                      : 'text-slate-300 hover:text-slate-100'
                  }`}
                >
                  <Sparkles className="w-4 h-4" aria-hidden="true" />
                  Asistente
                </button>
              </div>

              {desktopSideTab === 'registrar' && (
                <QuickEntryForm
                  defaultMonthKey={activeMonth}
                  onAddMovement={handleAddMovement}
                />
              )}
              {desktopSideTab === 'fijos' && (
                <FixedChecklist
                  items={fixedExpenses}
                  onTogglePaid={handleToggleFixedPaid}
                  onResetMonth={handleResetFixedMonth}
                  onAddFixedItem={handleAddFixedItem}
                  onDeleteFixedItem={handleDeleteFixedItem}
                />
              )}
              {desktopSideTab === 'asistente' && (
                <AssistantPanel
                  monthKey={activeMonth}
                  categoryTotals={summary.categoryTotals}
                  onConfirmSave={handleAddMovement}
                />
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {mobileTab === 'resumen' && (
              <>
                <MonthlySummaryCard summary={summary} onGoalChange={setSavingsGoalPercent} />
                <CategoryBreakdown
                  categories={summary.categoryTotals}
                  totalExpenses={summary.totalExpenses}
                />
                <MovementsList
                  movements={movements}
                  monthKey={activeMonth}
                  onDelete={handleDeleteMovement}
                />
              </>
            )}

            {mobileTab === 'registrar' && (
              <QuickEntryForm
                defaultMonthKey={activeMonth}
                onAddMovement={(draft) => {
                  handleAddMovement(draft);
                  setMobileTab('resumen');
                }}
              />
            )}

            {mobileTab === 'fijos' && (
              <FixedChecklist
                items={fixedExpenses}
                onTogglePaid={handleToggleFixedPaid}
                onResetMonth={handleResetFixedMonth}
                onAddFixedItem={handleAddFixedItem}
                onDeleteFixedItem={handleDeleteFixedItem}
              />
            )}

            {mobileTab === 'asistente' && (
              <AssistantPanel
                monthKey={activeMonth}
                categoryTotals={summary.categoryTotals}
                onConfirmSave={(draft) => {
                  handleAddMovement(draft);
                  setMobileTab('resumen');
                }}
              />
            )}
          </div>
        )}

        {/* Discreet Footer with Local Privacy Note & Clear Data option */}
        <footer className="mt-8 pt-4 border-t border-white/[0.06] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-500">
          <p>
            Datos guardados localmente en tu navegador. No solicitamos claves, tarjetas ni documentos.
          </p>
          <div className="flex items-center gap-2 shrink-0">
            {confirmClearAll ? (
              <>
                <button
                  type="button"
                  onClick={handleClearExamples}
                  className="min-h-[36px] px-3 rounded-lg bg-rose-500/20 text-rose-300 border border-rose-500/30 font-medium"
                >
                  Confirmar vaciar
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClearAll(false)}
                  className="min-h-[36px] px-3 rounded-lg text-slate-400 hover:text-slate-200"
                >
                  Cancelar
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClearAll(true)}
                className="min-h-[36px] px-2.5 rounded-lg text-slate-400 hover:text-rose-400 flex items-center gap-1.5 transition-colors"
              >
                <Trash className="w-3.5 h-3.5" aria-hidden="true" />
                Vaciar movimientos
              </button>
            )}
          </div>
        </footer>
      </main>

      {/* Mobile Fixed Bottom Thumb Navigation Bar (56px height -> total sticky 104px < 15% of 844px) */}
      <nav
        aria-label="Navegación principal móvil"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#0D0F12]/95 backdrop-blur-md border-t border-white/[0.08] pb-safe"
      >
        <div className="grid grid-cols-4 h-14 items-center">
          {(
            [
              { id: 'resumen', label: 'Resumen', icon: LayoutDashboard },
              { id: 'registrar', label: 'Registrar', icon: PlusCircle },
              { id: 'fijos', label: 'Fijos', icon: CheckSquare },
              { id: 'asistente', label: 'Asistente', icon: Sparkles },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = mobileTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMobileTab(tab.id)}
                aria-current={active ? 'page' : undefined}
                className={`h-full min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
                  active ? 'text-emerald-400' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="w-5 h-5" aria-hidden="true" />
                <span className="text-[11px] font-medium tracking-tight leading-none">
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
