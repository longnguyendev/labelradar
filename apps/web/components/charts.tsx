'use client';

import { MonthlyPoint } from '@/lib/types';
import { compactNumber, formatMonth } from '@/lib/api';

export function MonthlyBars({
  months,
  selectedMonth,
}: {
  months: MonthlyPoint[];
  selectedMonth?: string;
}) {
  const values = months.map((item) => item.newBrandsCount);
  const max = Math.max(1, ...values);
  const totalMax = Math.max(1, ...months.map((item) => item.totalBrands));
  const ticks = [max, Math.ceil(max * 0.66), Math.ceil(max * 0.33), 0].filter(
    (value, index, array) => array.indexOf(value) === index,
  );

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-4 text-[11px] font-medium text-slate-500">
        <span className="inline-flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-sm bg-moss-700" /> Thương hiệu mới
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-sm bg-lime-400" /> Kỳ đang chọn
        </span>
        <span className="ml-auto flex items-center gap-1.5 text-slate-400">
          Tổng theo dõi: {compactNumber(months[months.length - 1]?.totalBrands || 0)}
          <span className="text-slate-300">·</span>
          {formatMonth(months[months.length - 1]?.month)}
        </span>
      </div>
      <div className="relative h-[220px] pl-7">
        <div className="pointer-events-none absolute inset-y-0 left-7 right-0 flex flex-col justify-between pb-7">
          {ticks.map((tick) => (
            <div key={tick} className="flex items-center gap-2">
              <span className="absolute left-0 w-5 text-right text-[10px] tabular-nums text-slate-400">
                {tick}
              </span>
              <span className="h-px flex-1 bg-slate-100" />
            </div>
          ))}
        </div>
        <div className="relative flex h-full items-end gap-1.5 sm:gap-3">
          {months.map((item) => {
            const height = Math.max(4, (item.newBrandsCount / max) * 100);
            const selected = item.month === selectedMonth;
            return (
              <div
                key={item.month}
                className="group flex h-full flex-1 flex-col items-center justify-end"
                title={`${formatMonth(item.month)}: ${item.newBrandsCount} thương hiệu mới · tổng ${item.totalBrands} · outreach ${item.outreachSent}`}
              >
                <div className="relative flex w-full max-w-[42px] flex-1 items-end justify-center">
                  <span
                    className={`mb-1.5 text-[11px] font-bold tabular-nums transition ${
                      selected ? 'text-moss-700' : 'text-slate-500'
                    }`}
                  >
                    {item.newBrandsCount}
                  </span>
                  <div
                    className={`w-full rounded-t-[7px] transition-all duration-500 ${
                      selected
                        ? 'bg-lime-400 ring-1 ring-lime-500/30'
                        : 'bg-moss-700 group-hover:bg-moss-600'
                    }`}
                    style={{ height: `calc(${height}% - 20px)` }}
                  />
                </div>
                <span
                  className={`mt-2 inline-flex h-5 items-center whitespace-nowrap rounded-md px-1.5 text-[10px] font-semibold ${
                    selected
                      ? 'bg-lime-100 text-moss-800'
                      : 'text-slate-400 group-hover:text-slate-600'
                  }`}
                >
                  T{Number(item.month.slice(5, 7))}
                </span>
              </div>
            );
          })}
        </div>
      </div>
      <div className="mt-3 flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5 text-[11px] text-slate-500">
        <span>
          Tổng thương hiệu theo dõi kỳ này:{' '}
          <strong className="text-ink-900">
            {compactNumber(months[months.length - 1]?.totalBrands || 0)}
          </strong>
        </span>
        <span>
          Nhà máy: <strong className="text-ink-900">{months[months.length - 1]?.totalFactories || 0}</strong>
        </span>
        <span className="hidden sm:inline">
          Đầu mối: <strong className="text-ink-900">{months[months.length - 1]?.totalContacts || 0}</strong>
        </span>
      </div>
      <span className="sr-only">Tổng theo dõi tối đa {totalMax}</span>
    </div>
  );
}

const FUNNEL_COLORS = [
  'bg-ink-900',
  'bg-moss-700',
  'bg-moss-500',
  'bg-lime-500',
  'bg-amber-400',
  'bg-orange-500',
];

export function FunnelBars({
  stages,
}: {
  stages: { key: string; label: string; value: number }[];
}) {
  const max = Math.max(1, ...stages.map((stage) => stage.value));
  const first = max;
  return (
    <div className="space-y-5">
      {stages.map((stage, index) => (
        <div key={stage.key}>
          <div className="mb-1.5 flex items-end justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold tabular-nums text-slate-400">
                {String(index + 1).padStart(2, '0')}
              </span>
              <span className="text-[12.5px] font-medium text-slate-700">{stage.label}</span>
            </div>
            <div className="text-right">
              <span className="text-sm font-bold tabular-nums text-ink-900">
                {compactNumber(stage.value)}
              </span>
              <span className="ml-1.5 text-[10px] font-medium tabular-nums text-slate-400">
                {first > 0 ? Math.round((stage.value / first) * 100) : 0}%
              </span>
            </div>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
            <div
              className={`h-full rounded-full transition-all duration-700 ${FUNNEL_COLORS[index % FUNNEL_COLORS.length]}`}
              style={{ width: `${Math.max(stage.value > 0 ? 4 : 0, (stage.value / max) * 100)}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
