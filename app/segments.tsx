import { ChartNavigation } from './chart-navigation';
import { tr, localeCode } from '@/lib/i18n';
import { symbols, type Currency } from '@/lib/finance';
import { words } from './rhythm-text';
import type { ChartRange } from '@/lib/chart-viewport';
type Row = { date: string; total: number; missing: number };
type Props = {
  days: Row[];
  currency: Currency;
  selectedDay: string;
  onDay: (day: string) => void;
  getPlan: (day: string) => number | null;
  range: ChartRange;
  limits: ChartRange;
  onChange: (next: ChartRange) => void;
};
const sum = (rows: (number | null)[]) =>
  rows.includes(null)
    ? null
    : Math.round(rows.reduce<number>((n, x) => n + (x ?? 0), 0) * 100) / 100;
const stamp = (date: string) => date.slice(8) + '.' + date.slice(5, 7);
export function Segments({
  days,
  currency,
  selectedDay,
  onDay,
  getPlan,
  range,
  limits,
  onChange,
}: Props) {
  if (!days.length) return <p>{tr('Проверьте начало и конец периода.')}</p>;
  const sections = Math.min(7, days.length);
  function group(rows: Row[]) {
    const start = rows[0].date,
      end = rows[rows.length - 1].date;
    const plan = sum(rows.map((r) => getPlan(r.date))),
      cost = sum(rows.map((r) => (r.missing ? null : r.total)));
    const remainder =
      plan == null || cost == null
        ? null
        : Math.round((plan - cost) * 100) / 100;
    const ratio = plan != null && plan > 0 && cost != null ? cost / plan : null;
    return {
      start,
      end,
      plan,
      cost,
      remainder,
      ratio,
      pressed: start === end && start === selectedDay,
    };
  }
  const bins = Array.from({ length: sections }, (_, i) =>
    group(
      days.slice(
        Math.floor((i * days.length) / sections),
        Math.floor(((i + 1) * days.length) / sections),
      ),
    ),
  );
  // A missing plan is not zero. Keep all columns on one scale and
  // only show plan percentages for intervals that actually have a plan.
  const byAmount = bins.some((d) => d.cost != null && d.ratio == null);
  const peak = Math.max(0, ...bins.map((d) => d.cost ?? 0));
  const focus = bins.find((r) => r.pressed),
    summary = focus || group(days);
  function choose(i: number) {
    const r = bins[i];
    if (!r) return;
    r.start === r.end
      ? onDay(r.start)
      : onChange({ start: r.start, end: r.end });
  }
  const unit = symbols[currency] || currency;
  const fmt = (n: number | null) =>
    n == null
      ? '—'
      : new Intl.NumberFormat(localeCode(), { maximumFractionDigits: 2 })
          .format(n)
          .replaceAll('\u00a0', ' ');
  const short = (n: number | null) =>
    n == null
      ? '—'
      : Math.abs(n) >= 1e6
        ? new Intl.NumberFormat('en', { notation: 'compact', maximumSignificantDigits: 3 }).format(n)
        : Math.abs(n) >= 100000
          ? fmt(Math.round(n / 1000)) + 'k'
          : Math.abs(n) >= 10000
            ? fmt(Math.round(n / 100) / 10) + 'k'
            : fmt(Math.abs(n) < 10 ? n : Math.round(n));
  const money = (n: number | null) => fmt(n) + (n == null ? '' : ' ' + unit);
  const count = days.length + words(' дн.', ' d', ' дн.', ' วัน');
  const time = focus ? stamp(focus.start) : count;
  const hint = byAmount
    ? words(
        'Высота по расходам',
        'Height by spending',
        'Висота за витратами',
        'ความสูงตามรายจ่าย',
      )
    : days.length > 7
      ? words('По интервалам', 'By period', 'За періодами', 'แต่ละช่วง')
      : words('Шаг 10% плана', '10% per segment', 'Крок 10% плану', 'ขั้นละ 10%');
  const status = (r: typeof summary) =>
    r.cost == null
      ? words('Нет курса', 'No rate', 'Немає курсу', 'ไม่มีอัตรา')
      : r.remainder == null
        ? words('Нет плана', 'No plan', 'Немає плану', 'ไม่มีแผน')
        : r.remainder < 0
          ? words('Сверх плана', 'Over plan', 'Понад план', 'เกินแผน')
          : tr('Осталось');
  const facts = [
    [tr('План') + ' · ' + time, money(summary.plan)],
    [tr('Потрачено'), money(summary.cost)],
    [
      status(summary),
      money(summary.remainder == null ? null : Math.abs(summary.remainder)),
    ],
  ];
  return (
    <div className="studio">
      <div className="plotHint">
        <span>{hint}</span>
        <span>
          {days.length > 7
            ? words(
                'Нажми на интервал',
                'Tap a period',
                'Вибери період',
                'แตะช่วงเวลา',
              )
            : time + ' · ' + unit}
        </span>
      </div>
      <ChartNavigation
        range={range}
        limits={limits}
        onChange={onChange}
        onSelectDay={(index) => choose(+index)}
      >
        <div className={byAmount ? 'cols art by-amount' : 'cols art'}>
          {bins.map((d, i) => {
            const t = d.ratio;
            const fill = byAmount && d.cost != null
              ? (peak > 0 ? (d.cost / peak) * 13 : 0)
              : (t ?? 0) * 10;
            const label = [
              d.start === d.end
                ? stamp(d.start)
                : stamp(d.start) + '–' + stamp(d.end),
              tr('План') + ' ' + money(d.plan),
              tr('Потрачено') + ' ' + money(d.cost),
              status(d) +
                (d.remainder == null ? '' : ' ' + money(Math.abs(d.remainder))),
            ].join(' · ');
            return (
              <button
                key={d.start}
                data-direct-action="true"
                aria-label={label}
                aria-pressed={d.pressed}
                data-cell={i}
                data-from={d.start}
                data-to={d.end}
                onClick={() => choose(i)}
              >
                <span
                  className={
                    'visual ' + (d.cost == null ? 'no-rate' : t != null && t > 1 ? 'over' : '')
                  }
                >
                  <b>{short(d.cost)}</b>
                  <span className="ladder" aria-hidden="true">
                    {Array.from({ length: 13 }, (_, j) => (
                      <i
                        key={j}
                        style={
                          {
                            '--amount':
                              Math.min(
                                100,
                                Math.max(0, (fill - j) * 100),
                              ) + '%',
                          } as React.CSSProperties
                        }
                      />
                    ))}
                  </span>
                  <span>{t == null ? '—' : t >= 10 ? '≥1k%' : Math.round(100 * t) + '%'}</span>
                </span>
                <time>
                  {stamp(d.start)}
                  {d.end !== d.start ? '…' : ''}
                </time>
              </button>
            );
          })}
        </div>
      </ChartNavigation>
      <div className="facts" aria-live="polite" aria-atomic="true">
        {facts.map(([label, value]) => (
          <div key={label}>
            <span>{label}</span>
            <b className={value.length > 10 ? 'long-value' : undefined}>
              {value.replaceAll(' ', ' ')}
            </b>
          </div>
        ))}
      </div>
    </div>
  );
}
