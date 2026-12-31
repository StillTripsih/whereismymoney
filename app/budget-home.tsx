import { createHomeReturnTween } from '@/lib/home-return-tween';
import { BudgetTerm } from './budget-term';
import { balanceAdjustment } from '@/lib/budget-motion';
import { BudgetBalanceRow } from './budget-balance-row';
import { BudgetTopUp } from './budget-top-up';
import { ReceiptPhotoButton } from './receipt-photo-button';
import { createHomeScrollReturn } from '@/lib/home-scroll-return';
import { AmountKeypad } from './amount-keypad';
import {
  currentBudgetBalance,
  budgetFundingForBalance,
} from '@/lib/budget-balance';
import { BudgetFunding } from './budget-funding';
import type { ReactNode } from 'react';
import { BudgetPicker } from './budget-picker';
import { BudgetPlan } from './budget-plan';
import { BudgetAmount } from './budget-amount';
import { visibleCurrencies } from '@/lib/currency-settings';
import { BudgetDailyPreview } from './budget-daily-preview';
import { tr, localeCode, categoryLabel } from '@/lib/i18n';
import { AmountDisplay, useMoneyField } from './amount-display';
import { currencyInput } from '@/lib/currency-input';
import { quickCategories } from '@/lib/category-priority';
import { BudgetPeriod } from './budget-period';
import { Screen } from './screen';
import { WheelDate } from './wheel-date';
import { DailySummary } from './daily-summary';
import { CategoryBudgets } from './category-budgets';
import type { CategoryBudget } from '@/lib/budget';
import { useState, useRef, useEffect } from 'react';
import {
  Camera,
  Mic,
  Plus,
  SlidersHorizontal,
  ArrowUpRight,
  MoreHorizontal,
  Calculator,
  Check,
  Wallet,
} from 'lucide-react';
import { budgetStatus, validBudget, type Budget } from '@/lib/budget';
import {
  calculate,
  money,
  today,
  daysBetween,
  convert,
  entriesForBudget,
  MAIN_BUDGET_ID,
  type State,
  type Entry,
  type Currency,
} from '@/lib/finance';
import { CatIcon, Picker, categoryOptions } from './ui';
import type { Draft } from './entry-form';
import { walletText } from './wallet-controls';
export function BudgetHome({
  expr,
  setExpr,
  selected,
  setSelected,
  finished,
  data,
  day,
  ready,
  onBudget,
  onBudgets,
  onSave,
  onDraft,
  tracked,
  setTracked,
  children,
  onOpenWallet,
}: {
  expr: string;
  setExpr: (v: string) => void;
  selected: string;
  setSelected: (s: string) => void;
  finished: () => void;
  onOpenWallet: () => void;
  children?: ReactNode;
  data: State;
  day: string;
  ready: boolean;
  tracked: string;
  setTracked: (id: string) => void;
  onBudgets: (b: CategoryBudget[], adjustments?: Entry[]) => Promise<void>;
  onBudget: (b: Budget, adjustments?: Entry[]) => Promise<void>;
  onSave: (e: Entry[]) => Promise<void>;
  onDraft: (d: Draft) => void;
}) {
  const [editing, setEditing] = useState(false),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false);
  const [topUp, setTopUp] = useState(false);
  const lower = useRef<HTMLDivElement>(null);
  const autoReturn = useRef<ReturnType<typeof createHomeScrollReturn> | null>(
    null,
  );
  function returnHome() {
    autoReturn.current?.reset();
  }
  useEffect(() => {
    const element = lower.current;
    if (!element) return;
    let fingers = 0;
    const pointers = new Set<number>();
    const blocked = () =>
      fingers > 0 ||
      pointers.size > 0 ||
      document.hidden ||
      !!document.querySelector('[role="dialog"][aria-modal="true"]') ||
      !!(
        element.contains(document.activeElement) &&
        document.activeElement?.matches(
          'input,textarea,select,[contenteditable=true]',
        )
      );
    const tween = createHomeReturnTween({
      read: () => element.scrollTop,
      write: (n) => {
        element.scrollTop = n;
      },
      blocked,
      request: (fn) => requestAnimationFrame(fn),
      cancel: (id) => cancelAnimationFrame(id),
      reduced: () =>
        window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    });
    const controller = createHomeScrollReturn({
      isScrolled: () => element.scrollTop > 1,
      isBlocked: blocked,
      reset: () => tween.start(),
    });
    autoReturn.current = controller;
    element.scrollTop = 0;
    const resize = () =>
      element.style.setProperty(
        '--keypad-viewport',
        element.clientHeight + 'px',
      );
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(element);
    const activity = () => controller.activity();
    const hold = () => {
      tween.stop();
      controller.hold();
    };
    const down = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      pointers.add(event.pointerId);
      hold();
    };
    const up = (event: PointerEvent) => {
      if (event.pointerType === 'touch' || !pointers.has(event.pointerId))
        return;
      pointers.delete(event.pointerId);
      if (!pointers.size && !fingers) controller.release();
    };
    const touchStart = (event: TouchEvent) => {
      if (!(event.target instanceof Node) || !element.contains(event.target))
        return;
      fingers = event.touches.length;
      hold();
    };
    const touchEnd = (event: TouchEvent) => {
      if (!fingers) return;
      fingers = event.touches.length;
      if (!fingers && !pointers.size) controller.release();
    };
    const touchCancel = (event: TouchEvent) => {
      fingers = event.touches.length;
      hold();
      if (!fingers && !pointers.size) controller.release();
    };
    const visibility = () => {
      if (document.hidden) hold();
      else if (!fingers && !pointers.size) controller.release();
    };
    const blur = () => hold();
    element.addEventListener('scroll', activity, { passive: true });
    element.addEventListener('wheel', activity, { passive: true });
    element.addEventListener('click', activity);
    element.addEventListener('keydown', activity);
    element.addEventListener('pointerdown', down, { passive: true });
    document.addEventListener('touchstart', touchStart, {
      passive: true,
      capture: true,
    });
    document.addEventListener('pointerup', up, { passive: true });
    document.addEventListener('pointercancel', up, { passive: true });
    document.addEventListener('touchend', touchEnd, {
      passive: true,
      capture: true,
    });
    document.addEventListener('touchcancel', touchCancel, {
      passive: true,
      capture: true,
    });
    document.addEventListener('visibilitychange', visibility);
    window.addEventListener('blur', blur);
    return () => {
      tween.stop();
      observer.disconnect();
      controller.dispose();
      autoReturn.current = null;
      element.removeEventListener('scroll', activity);
      element.removeEventListener('wheel', activity);
      element.removeEventListener('click', activity);
      element.removeEventListener('keydown', activity);
      element.removeEventListener('pointerdown', down);
      document.removeEventListener('touchstart', touchStart, true);
      document.removeEventListener('pointerup', up);
      document.removeEventListener('pointercancel', up);
      document.removeEventListener('touchend', touchEnd, true);
      document.removeEventListener('touchcancel', touchCancel, true);
      document.removeEventListener('visibilitychange', visibility);
      window.removeEventListener('blur', blur);
    };
  }, [tracked, editing]);
  const scoped = data.categoryBudgets?.find((b) => b.id === tracked);
  const b = tracked === MAIN_BUDGET_ID ? data.budget : scoped;
  const trackedEntries = entriesForBudget(data.entries, tracked);
  const [moreCategories, setMoreCategories] = useState(false);
  const lock = useRef(false);
  const currency = b?.currency || data.display;
  const missing = tracked !== MAIN_BUDGET_ID && !scoped;
  const walletName =
    tracked === MAIN_BUDGET_ID
      ? tr('Основной бюджет')
      : scoped?.name || tr('Выберите бюджет');
  function selectWallet(id: string) {
    if (id === tracked) return;
    if (expr || selected || busy || lock.current) {
      setError(walletText(4));
      return;
    }
    setError('');
    setTracked(id);
  }
  const field = useMoneyField(expr, currency, setExpr, setError);
  const convertedAmount = b
    ? convert(b.amount, b.currency, currency, data.rates)
    : null;
  const shownBudget =
    b && convertedAmount !== null
      ? {
          ...b,
          amount: Math.round(convertedAmount * 100) / 100,
          currency,
          ...(b.dailyLimit === undefined
            ? {}
            : {
                dailyLimit:
                  Math.round(
                    (convert(b.dailyLimit, b.currency, currency, data.rates) ??
                      b.dailyLimit) * 100,
                  ) / 100,
              }),
        }
      : b;
  const status = b ? budgetStatus(shownBudget!, trackedEntries, day) : null;
  const quick = quickCategories(data)
    .map((id) => data.categories.find((c) => c.id === id && !c.archived))
    .filter((c) => !!c);
  const activeCats = data.categories.filter((c) => !c.archived);
  const budgetOptions = [
    [
      MAIN_BUDGET_ID,
      <span className="budget-choice">
        <Wallet />
        <span>
          <b>{tr('Основной бюджет')}</b>
          <small>{tr('Все прежние операции')}</small>
        </span>
      </span>,
    ],
    ...(data.categoryBudgets || []).map((item) => [
      item.id,
      <span className="budget-choice">
        <Wallet />
        <span>
          <b>{item.name}</b>
          <small>
            {item.categories
              .map(
                (id) =>
                  categoryLabel(data.categories.find((c) => c.id === id)) || id,
              )
              .join(' · ')}
          </small>
        </span>
      </span>,
    ]),
  ];
  let amount: number | null = null;
  try {
    amount = currency === 'THB' ? Math.round(calculate(expr)) : calculate(expr);
  } catch {}
  async function save() {
    if (lock.current) return;
    if (missing) {
      setError(walletText(6));
      return;
    }
    setError('');
    if (!amount || amount <= 0) {
      setError(tr('Введите сумму расхода'));
      return;
    }
    if (selected && !activeCats.some((c) => c.id === selected)) {
      setError(tr('Выберите категорию'));
      return;
    }
    lock.current = true;
    setBusy(true);
    try {
      await onSave([
        {
          id: crypto.randomUUID(),
          group: crypto.randomUUID(),
          amount,
          currency,
          kind: 'expense',
          category: selected || 'cat-unknown',
          date: day,
          note: '',
          rates: { ...data.rates },
          created: new Date().toISOString(),
          budgetId: tracked,
        },
      ]);
      setExpr('');
      setSelected('');
      field.ref.current?.blur();
      finished();
      returnHome();
    } catch (e: any) {
      setError(tr(e.message));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  if (editing)
    return (
      <Screen
        className="budget-screen"
        title={
          tracked === MAIN_BUDGET_ID
            ? tr('Основной бюджет')
            : scoped?.name || tr('Бюджеты')
        }
        backIcon={<Wallet size={26} />}
        back={() => setEditing(false)}
      >
        <BudgetEditor
          value={b}
          data={data}
          budgetId={tracked}
          scope={scoped?.categories}
          available={visibleCurrencies(data)}
          categories={data.categories}
          ready={ready}
          onTopUp={b ? () => setTopUp(true) : undefined}
          onSave={async (next, adjustments = []) => {
            if (scoped)
              await onBudgets(
                (data.categoryBudgets || []).map((old) =>
                  old.id === scoped.id ? { ...old, ...next } : old,
                ),
                adjustments,
              );
            else await onBudget(next, adjustments);
            setEditing(false);
          }}
        />
        {topUp && (
          <BudgetTopUp
            data={data}
            budgetId={tracked}
            onSave={async (entries) => {
              await onSave(entries);
              setEditing(false);
            }}
            onClose={() => setTopUp(false)}
          />
        )}
      </Screen>
    );
  return (
    <div className="budget-home">
      <div className="home-top">
        <div className="home-actions">
          <div className="home-budget-chooser">
            <BudgetPicker
              data={data}
              label={tr('Выбор бюджета') + ' · ' + walletName}
              value={[tracked]}
              onChange={(ids) => selectWallet(ids[0])}
            />
          </div>
        </div>
        <DailySummary
          budgetName={walletName}
          budget={shownBudget}
          entries={trackedEntries}
          day={day}
          onEdit={() => (b ? setEditing(true) : onOpenWallet())}
        />{' '}
        <div className="quick-categories">
          {quick.map((c) => (
            <button
              key={c.id}
              title={categoryLabel(c)}
              aria-label={categoryLabel(c)}
              className={selected === c.id ? 'chosen' : ''}
              aria-pressed={selected === c.id}
              onClick={() => setSelected(selected === c.id ? '' : c.id)}
            >
              <CatIcon category={c} />
            </button>
          ))}
          <button
            className={moreCategories ? 'chosen' : ''}
            aria-label={tr('Другая категория')}
            title={tr('Другая категория')}
            aria-expanded={moreCategories}
            aria-controls="quick-category-picker"
            onClick={() => setMoreCategories(!moreCategories)}
          >
            <MoreHorizontal size={24} />
          </button>
        </div>
        {moreCategories && (
          <div className="other-category" id="quick-category-picker">
            <Picker
              value={selected}
              onChange={(id) => {
                setSelected(id);
                setMoreCategories(false);
              }}
              options={categoryOptions(activeCats)}
              label={tr('Категория расхода')}
              autoOpen
              onDismiss={() => setMoreCategories(false)}
            />
          </div>
        )}
        <p className="selected-category" aria-live="polite">
          {selected
            ? categoryLabel(activeCats.find((c) => c.id === selected))
            : ''}
        </p>
      </div>
      <div className="home-lower" ref={lower}>
        <section className="quick-expense" aria-label={tr('Быстрый расход')}>
          {error && (
            <p className="error" role="alert">
              {tr(error)}
            </p>
          )}
          <div className="money-line with-methods">
            <div className="entry-methods">
              <ReceiptPhotoButton
                onSelect={(file) =>
                  onDraft({
                    category: selected,
                    method: 'photo',
                    file,
                    budgetId: tracked,
                  })
                }
              />
              <button
                aria-label={tr('Голос')}
                onClick={() =>
                  onDraft({
                    category: selected,
                    method: 'voice',
                    budgetId: tracked,
                  })
                }
              >
                <Mic />
              </button>
            </div>
            <AmountDisplay
              text={expr}
              currency={currency}
              field={field}
              disabled={busy}
            />
            <button
              data-direct-action="true"
              className="primary save-circle"
              aria-label={tr('Сохранить расход') + ' · ' + walletName}
              disabled={missing || !ready || busy || !amount || amount <= 0}
              onClick={save}
            >
              <Check />
            </button>
          </div>
          <AmountKeypad
            currency={currency}
            onKey={field.onKey}
            disabled={busy}
          />
        </section>

        {children}
      </div>
    </div>
  );
}
export function BudgetEditor({
  value,
  categories,
  ready,
  onSave,
  onCancel,
  available,
  data,
  scope,
  budgetId = 'main',
  onTopUp,
}: {
  onTopUp?: () => void;
  budgetId?: string;
  value?: Budget;
  data?: State;
  scope?: string[];
  available?: Currency[];
  categories: State['categories'];
  ready: boolean;
  onSave: (b: Budget, adjustments?: Entry[]) => Promise<void>;
  onCancel?: () => void;
}) {
  const now = today(),
    endOfMonth = new Date(
      Number(now.slice(0, 4)),
      Number(now.slice(5, 7)),
      0,
    ).getDate();
  const [amount, setAmount] = useState(() => {
      const balance =
        value && data
          ? currentBudgetBalance(data, value, budgetId, now)
          : value?.amount;
      return balance == null
        ? ''
        : String(value?.currency === 'THB' ? Math.round(balance) : balance);
    }),
    [daily, setDaily] = useState(
      value?.dailyLimit !== undefined ? String(value.dailyLimit) : '',
    ),
    [currency, setCurrency] = useState<Currency>(
      value?.currency || data?.display || 'THB',
    ),
    [start, setStart] = useState(now),
    [end, setEnd] = useState(
      value?.end && value.end >= now ? value.end : now.slice(0, 8) + endOfMonth,
    ),
    [operation, setOperation] = useState<'add' | 'subtract' | 'reconcile'>(
      'reconcile',
    ),
    [timeless, setTimeless] = useState(value?.timeless || false),
    [policy, setPolicy] = useState<Budget['policy']>(value?.policy || 'spread'),
    [quick, setQuick] = useState(value?.quick || ['cat-0', 'cat-1', 'cat-fun']),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false);
  async function save() {
    setError('');
    try {
      if (daily && currencyInput(daily, currency) <= 0)
        throw Error(tr('Дневной лимит должен быть больше нуля'));
      const adjustment =
        value && data
          ? balanceAdjustment(
              data,
              budgetId,
              'reconcile',
              currencyInput(amount, currency),
              currency,
            )
          : null;
      if (adjustment && operation !== 'reconcile') {
        adjustment.budgetAdjustment = operation;
        adjustment.note =
          operation === 'add' ? 'Пополнение бюджета' : 'Уменьшение бюджета';
      }
      const adjustments = adjustment ? [adjustment] : [];
      const next = {
        timeless,
        amount: budgetFundingForBalance(
          currencyInput(amount, currency),
          currency,
          timeless ? '0001-01-01' : start,
          timeless ? '9999-12-31' : end,
          data
            ? { ...data, entries: [...data.entries, ...adjustments] }
            : undefined,
          budgetId,
          now,
        ),
        currency,
        start,
        end,
        policy,
        quick,
        dailyLimit: daily ? currencyInput(daily, currency) : undefined,
      };
      if (!validBudget(next))
        throw Error(tr('Проверьте баланс и период до 366 дней'));
      setBusy(true);
      await onSave(next, adjustments);
    } catch (e: any) {
      setError(tr(e.message));
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="budget-editor">
      <BudgetBalanceRow
        onTopUp={undefined}
        disabled={!ready || busy}
        currency={
          <Picker
            value={currency}
            onChange={(v) => {
              const next = v as Currency;
              const n = convert(
                Number(amount || 0),
                currency,
                next,
                data?.rates || {
                  THB: 1,
                  USD: null,
                  UAH: null,
                  date: now,
                  source: 'manual',
                },
              );
              if (n !== null) {
                setAmount(String(Math.round(n)));
                setCurrency(next);
                setDaily('');
              }
            }}
            options={(available || [currency]).map((c) => [c, c])}
            label={tr('Валюта бюджета')}
          />
        }
      >
        <BudgetFunding
          amount={amount}
          currency={currency}
          start={start}
          end={end}
          data={data}
          budgetId={budgetId}
          onChange={setAmount}
          onMode={setOperation}
        />
      </BudgetBalanceRow>
      <BudgetTerm value={timeless} onChange={setTimeless}>
        <BudgetPeriod
          start={start}
          end={end}
          onStart={setStart}
          onEnd={setEnd}
        />
      </BudgetTerm>
      {!timeless && (
        <BudgetPlan
          amount={amount}
          currency={currency}
          start={start}
          end={end}
          daily={daily}
          onDaily={setDaily}
          data={data}
          budgetId={budgetId}
          scope={scope}
        />
      )}

      {error && (
        <p className="error" role="alert">
          {tr(error)}
        </p>
      )}
      <div className="budget-footer">
        <div className="field">
          <Picker
            value={policy}
            onChange={(v) => setPolicy(v as Budget['policy'])}
            options={[
              ['spread', tr('Распределять на оставшиеся дни')],
              ['reserve', tr('Откладывать в резерв')],
            ]}
            label={tr('Как учитывать экономию')}
          />
        </div>
        <button
          className="primary save-circle"
          aria-label={tr('Сохранить бюджет')}
          disabled={!ready || busy}
          onClick={save}
        >
          <Check />
        </button>
      </div>
    </section>
  );
}
