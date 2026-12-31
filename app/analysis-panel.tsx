import { MoneyField } from './money-field';
import { plannedForDay } from '@/lib/budget-motion';
import { periods, words } from './rhythm-text';
import { Segments } from './segments';
import { dailyExpenses } from '@/lib/daily-expenses';
import { useState, useMemo } from 'react';
import { Layers, Search } from 'lucide-react';
import { BudgetPicker } from './budget-picker';
import { Picker, categoryOptions, CatIcon } from './ui';
import { WheelDate } from './wheel-date';
import { EmptyLines } from './empty-lines';
import { analysisBounds } from '@/lib/analysis-periods';
import { budgetStatus } from '@/lib/budget';
import { searchExpenses } from '@/lib/expense-search';
import { categoryColor } from '@/lib/daily-expenses';
import { tr, categoryLabel, localeCode } from '@/lib/i18n';
import {
  entriesForBudget,
  entryBudgetId,
  shiftDate,
  daysBetween,
  convert,
  symbols,
  type Currency,
  type State,
  type Entry,
} from '@/lib/finance';
// Keep converted amounts at the same precision as the segmented chart.
function money(n: number | null, currency: Currency) {
  if (n === null) return '—';
  return new Intl.NumberFormat(localeCode(), { maximumFractionDigits: 2 })
    .format(Math.round(n * 100) / 100).replaceAll('\u00a0', ' ') + ' ' + symbols[currency];
}
export function AnalysisPanel({
  data,
  day,
  initialBudget,
  onEntry,
}: {
  data: State;
  day: string;
  initialBudget: string;
  onEntry: (entry: Entry) => void;
}) {
  const [budgets, setBudgets] = useState([initialBudget]),
    [period, setPeriod] = useState('week'),
    [selectedDay, setSelectedDay] = useState(''),
    [custom, setCustom] = useState({ start: day, end: day }),
    [category, setCategory] = useState('all'),
    [searching, setSearching] = useState(false),
    [query, setQuery] = useState(''),
    [min, setMin] = useState(''),
    [max, setMax] = useState(''),
    [time, setTime] = useState('');
  const currency = data.display,
    source = data.entries.filter(
      (e) => budgets.includes('all') || budgets.includes(entryBudgetId(e)),
    ),
    anchor = day,
    bounds = analysisBounds(period, custom.start, custom.end, anchor, source),
    valid = bounds.start <= bounds.end,
    entries = source
      .filter(
        (e) =>
          e.kind === 'expense' &&
          e.date >= bounds.start &&
          e.date <= bounds.end,
      )
      .sort(
        (a, b) =>
          b.date.localeCompare(a.date) || b.created.localeCompare(a.created),
      ),
    selection = selectedDay
      ? entries.filter((e) => e.date === selectedDay)
      : entries,
    filtered = searchExpenses(
      selection.filter((e) => category === 'all' || e.category === category),
      data,
      query,
      currency,
      min,
      max,
      time,
    );
  const available = [
    ...(data.budget ? [{ id: 'main', ...data.budget }] : []),
    ...(data.categoryBudgets || []),
  ].filter((b) => budgets.includes('all') || budgets.includes(b.id));
  let remaining = 0,
    missing = false;
  for (const b of available) {
    const status = budgetStatus(b, entriesForBudget(data.entries, b.id), day),
      n = convert(status.totalLeft, b.currency, currency, data.rates);
    if (status.missing || n === null) missing = true;
    else remaining += n;
  }
  const totals = data.categories
    .map((c) => {
      let unavailable = false;
      let total = 0,
        count = 0;
      for (const e of selection.filter((e) => e.category === c.id)) {
        const n = convert(e.amount, e.currency, currency, data.rates);
        if (n !== null) total += Math.round(n * 100);
        else unavailable = true;
        count++;
      }
      return { ...c, total: total / 100, count, unavailable };
    })
    .filter((c) => c.count)
    .sort((a, b) => b.total - a.total);
  const days = useMemo(
    () =>
      dailyExpenses(
        source.map((e) => ({ ...e, rates: data.rates })),
        currency,
        bounds.start,
        bounds.end,
        data.rates,
      ),
    [data.entries, budgets, currency, bounds.start, bounds.end, data.rates],
  );
  const planLookup = useMemo(
    () =>
      new Map(
        (data.dailyBudgetPlans || []).map((p) => [
          p.budgetId + '|' + p.date,
          p,
        ]),
      ),
    [data.dailyBudgetPlans],
  );
  const getPlan = (date: string) =>
    plannedForDay(data, budgets, date, currency, planLookup);
  const selected = days.find((d) => d.date === selectedDay);
  const plan = selected ? getPlan(selected.date) : null;
  const difference =
    plan !== null && selected && !selected.missing
      ? Math.round((plan - selected.total) * 100) / 100
      : null;
  const chooseDay = (date: string) =>
    setSelectedDay((old) => (old === date ? '' : date));
  const changePeriod = (p: string) => {
    setPeriod(p);
    setSelectedDay('');
  };
  const selectionTotal = totals.reduce((sum, row) => sum + row.total, 0);
  const missingExpenses = selection.some(
    (e) => convert(e.amount, e.currency, currency, data.rates) === null,
  );
  const setWindow = (next: { start: string; end: string }) => {
    setCustom(next);
    setPeriod('custom');
    setSelectedDay('');
  };
  return (
    <div className="analysis-page">
      <div className="analysis-fixed">
        <section className="analysis-header">
          <div className="analysis-heading-row">
            <Picker
              value={category}
              onChange={(id) => {
                setCategory(id);
              }}
              trigger={<Layers />}
              label={tr('Фильтр категории')}
              options={[
                [
                  'all',
                  <span className="category-option">
                    <span className="entry-icon">
                      <Layers />
                    </span>
                    <span>{tr('Все категории')}</span>
                  </span>,
                ],
                ...categoryOptions(data.categories),
              ]}
            />
            <div
              className="analysis-balance"
              aria-label={tr('Остаток бюджета')}
            >
              {missing
                ? '—'
                : new Intl.NumberFormat(localeCode(), {
                    maximumFractionDigits: currency === 'THB' ? 0 : 2,
                  })
                    .formatToParts(remaining)
                    .map((p) => (p.type === 'group' ? '\u202f' : p.value))
                    .join('')}
              <small>{symbols[currency]}</small>
            </div>
            <BudgetPicker
              data={data}
              value={budgets}
              onChange={(ids) => {
                setBudgets(ids);
                setSelectedDay('');
              }}
              multiple
            />
          </div>
          <div className="analysis-dates">
            <WheelDate
              portal
              value={bounds.start}
              label={tr('Начало периода')}
              onChange={(start) => setWindow({ start, end: bounds.end })}
            />
            <div>
              <small>
                {valid
                  ? daysBetween(bounds.start, bounds.end) +
                    words(' дн.', ' d', ' дн.', ' วัน')
                  : '—'}
              </small>
            </div>
            <WheelDate
              portal
              value={bounds.end}
              label={tr('Конец периода')}
              onChange={(end) => setWindow({ start: bounds.start, end })}
            />
          </div>
          <div
            className="analysis-periods"
            role="group"
            aria-label={tr('Период')}
          >
            {[
              ['today', '1'],
              ['week', '7'],
              ['month', 'Месяц'],
              ['year', 'Год'],
              ['all', 'Все'],
            ].map(([id, label]) => (
              <button
                key={id}
                data-direct-action="true"
                aria-label={periods(id)}
                aria-pressed={period === id}
                onClick={() => changePeriod(id)}
              >
                {periods(id)}
              </button>
            ))}
          </div>
        </section>
        <section className="analysis-chart-block">
          {valid ? (
            <Segments
              days={days}
              currency={currency}
              selectedDay={selectedDay}
              onDay={chooseDay}
              getPlan={getPlan}
              range={bounds}
              limits={{
                start: [
                  shiftDate(day, -364),
                  bounds.start,
                  ...source.map((e) => e.date),
                ].sort()[0],
                end: day,
              }}
              onChange={setWindow}
            />
          ) : (
            <p role="alert">{tr('Проверьте начало и конец периода.')}</p>
          )}
        </section>
      </div>
      <section
        className="analysis-records"
        role="region"
        tabIndex={0}
        aria-label={tr('Категории и операции')}
      >
        <div className="analysis-selection-summary">
          <span>
            {selectedDay
              ? selectedDay.split('-').reverse().join('.')
              : tr('Расходы за выбранный период')}
          </span>
          <strong>
            {missingExpenses ? '—' : money(selectionTotal, currency)}
          </strong>
          {selectedDay && (
            <button
              data-direct-action="true"
              aria-label={tr('Все дни периода')}
              onClick={() => setSelectedDay('')}
            >
              ×
            </button>
          )}
        </div>
        {missingExpenses && (
          <p className="small muted">{tr('Не хватает курса')}</p>
        )}
        {selected && (
          <div className="radial-day-summary">
            <span>
              {tr('Запланировано')} <b>{money(plan, currency)}</b>
            </span>
            <span>
              {tr('Потрачено')}{' '}
              <b>{money(selected.missing ? null : selected.total, currency)}</b>
            </span>
            {difference !== null && (
              <span>
                {tr(difference < 0 ? 'Перерасход' : 'Не потрачено')}{' '}
                <b>{money(Math.abs(difference), currency)}</b>
              </span>
            )}
          </div>
        )}
        <div className="analysis-category-totals">
          {totals.map((c) => (
            <button
              data-direct-action="true"
              key={c.id}
              title={categoryLabel(c)}
              aria-label={categoryLabel(c) + ' · ' + money(c.unavailable ? null : c.total, currency)}
              aria-pressed={category === c.id}
              onClick={() => setCategory(category === c.id ? 'all' : c.id)}
            >
              <CatIcon category={c} color={categoryColor(c.id)} />
              <span>{categoryLabel(c)}</span>
              <b>{money(c.unavailable ? null : c.total, currency)}</b>
            </button>
          ))}
        </div>
        <div className="analysis-list-toolbar">
          <span>
            {tr('Все операции')} · {filtered.length}
          </span>
          <button
            data-direct-action="true"
            aria-label={tr('Поиск операций')}
            aria-expanded={searching}
            onClick={() => setSearching(!searching)}
          >
            <Search />
          </button>
        </div>
        {searching && (
          <div className="analysis-search">
            <input
              aria-label={tr('Дата, название или сумма')}
              placeholder={tr('Дата, название или сумма')}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <div>
              <MoneyField
                aria-label={tr('Сумма от')}
                placeholder={tr('Сумма от')}
                inputMode="decimal"
                value={min}
                onChange={(e) => setMin(e.target.value)}
              />
              <MoneyField
                aria-label={tr('Сумма до')}
                placeholder={tr('Сумма до')}
                inputMode="decimal"
                value={max}
                onChange={(e) => setMax(e.target.value)}
              />
              <input
                aria-label={tr('Примерное время')}
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
              />
            </div>
          </div>
        )}
        {filtered.length ? (
          filtered.map((e, index) => (
            <div key={e.id}>
              {(index === 0 || filtered[index - 1].date !== e.date) && (
                <header className="operation-day-heading">
                  <time>{e.date.split('-').reverse().join('.')}</time>
                  <span>
                    {tr('Запланировано')} <b>{money(getPlan(e.date), currency)}</b>
                  </span>
                  <span>
                    {tr('Потрачено')}{' '}
                    <b>
                      {money(
                        days.find((d) => d.date === e.date && !d.missing)
                          ?.total ?? null,
                        currency,
                      )}
                    </b>
                  </span>
                </header>
              )}
              <button
                data-direct-action="true"
                className="analysis-transaction"
                key={e.id}
                onClick={() => onEntry(e)}
              >
                <span className="analysis-transaction-amount">
                  {money(
                    convert(e.amount, e.currency, currency, data.rates),
                    currency,
                  )}
                </span>
                <CatIcon
                  category={data.categories.find((c) => c.id === e.category)}
                  color={categoryColor(e.category)}
                />
                <span>
                  <b>
                    {e.note ||
                      categoryLabel(
                        data.categories.find((c) => c.id === e.category),
                      )}
                  </b>
                  <small>
                    {e.date.split('-').reverse().join('.')} ·{' '}
                    {new Date(e.created).toLocaleTimeString(localeCode(), {
                      hour: '2-digit',
                      minute: '2-digit',
                      timeZone: 'Asia/Bangkok',
                    })}
                  </small>
                </span>
              </button>
            </div>
          ))
        ) : (
          <EmptyLines />
        )}
      </section>
    </div>
  );
}
