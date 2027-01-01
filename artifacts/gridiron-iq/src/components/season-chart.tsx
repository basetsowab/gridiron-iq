import { useMemo, useState } from 'react';
import type { SeasonStats } from '@/data/api';
import { Bar, BarChart, CartesianGrid, Cell, LabelList, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Segmented } from '@/components/bits';
import { metric, showValue, sortSeasons, type Group, type Metric, type MetricId } from '@/lib/stats';

export const SERIES = [
  { color: 'hsl(var(--chart-1))', dash: undefined },
  { color: 'hsl(var(--chart-2))', dash: '7 4' },
  { color: 'hsl(var(--chart-3))', dash: '2 4' },
];

export const AXIS = {
  stroke: 'hsl(var(--muted-foreground))',
  tick: { fill: 'hsl(var(--muted-foreground))', fontSize: 13, fontFamily: 'var(--app-font-mono)' },
  tickLine: false,
};

export const TOOLTIP = {
  contentStyle: {
    background: 'hsl(var(--popover))',
    color: 'hsl(var(--popover-foreground))',
    border: '1px solid hsl(var(--popover-border))',
    borderRadius: 4,
    fontSize: 14,
  },
  itemStyle: { color: 'hsl(var(--popover-foreground))', padding: 0 },
  labelStyle: { fontWeight: 700 },
  cursor: { fill: 'hsl(var(--foreground) / 0.06)', stroke: 'hsl(var(--foreground) / 0.3)' },
};

interface View {
  id: string;
  label: string;
  metrics: MetricId[];
  line?: boolean;
}

const VIEWS: Record<Group, View[]> = {
  all: [],
  passing: [
    { id: 'yards', label: 'Yards', metrics: ['passYds'] },
    { id: 'td-int', label: 'TD and INT', metrics: ['passTd', 'passInt'] },
    { id: 'rate', label: 'Completion %', metrics: ['cmpPct'], line: true },
    { id: 'epa', label: 'EPA', metrics: ['epa'] },
  ],
  rushing: [
    { id: 'yards', label: 'Rush yards', metrics: ['rushYds'] },
    { id: 'rate', label: 'Per carry', metrics: ['ypc'], line: true },
    { id: 'td', label: 'Touchdowns', metrics: ['rushTd', 'recTd'] },
    { id: 'receiving', label: 'Rec yards', metrics: ['recYds'] },
  ],
  receiving: [
    { id: 'yards', label: 'Yards', metrics: ['recYds'] },
    { id: 'volume', label: 'Targets and catches', metrics: ['tgt', 'rec'] },
    { id: 'td', label: 'Touchdowns', metrics: ['recTd'] },
    { id: 'share', label: 'Target share', metrics: ['tgtShare'], line: true },
  ],
  defense: [
    { id: 'tackles', label: 'Tackles', metrics: ['tackles'] },
    { id: 'sacks', label: 'Sacks', metrics: ['sacks'] },
    { id: 'int', label: 'Interceptions', metrics: ['defInt'] },
  ],
  other: [{ id: 'games', label: 'Games', metrics: ['games'] }],
};

function best(rows: Record<string, number | null>[], m: Metric) {
  let top: Record<string, number | null> | null = null;
  for (const row of rows) {
    const value = row[m.id];
    if (value !== null && value !== undefined && (top === null || value > (top[m.id] ?? -Infinity))) top = row;
  }
  return top;
}

export function SeasonChart({ seasons, group, name }: { seasons: SeasonStats[]; group: Group; name: string }) {
  const views = useMemo(
    () => VIEWS[group].filter((v) => v.metrics.some((id) => seasons.some((s) => metric(id).get(s)))),
    [group, seasons],
  );
  const [viewId, setViewId] = useState('');
  const view = views.find((v) => v.id === viewId) ?? views[0];

  const rows = useMemo(() => {
    if (!view || seasons.length === 0) return [];
    const ordered = sortSeasons(seasons);
    const first = ordered[0].season;
    const last = ordered[ordered.length - 1].season;
    // Keep missed years on the axis so a gap in a career looks like a gap.
    return Array.from({ length: last - first + 1 }, (_, i) => {
      const season = ordered.find((s) => s.season === first + i);
      const row: Record<string, number | null> = { season: first + i };
      for (const id of view.metrics) row[id] = season ? metric(id).get(season) : null;
      return row;
    });
  }, [seasons, view]);

  if (!view) return <p className="p-4 text-muted-foreground">No counted statistics to chart for this player.</p>;

  const metrics = view.metrics.map(metric);
  const single = metrics.length === 1;
  const top = best(rows, metrics[0]);
  const summary = top ? `Best ${metrics[0].label.toLowerCase()}: ${showValue(metrics[0], top[metrics[0].id])} in ${top.season}.` : '';
  const margin = { top: 24, right: 8, bottom: 0, left: 0 };
  const format = (value: unknown, label: unknown): [string, string] => {
    const m = metrics.find((item) => item.label === label) ?? metrics[0];
    return [showValue(m, typeof value === 'number' ? value : null), m.label];
  };
  const axes = [
    <CartesianGrid key="grid" vertical={false} stroke="hsl(var(--border))" />,
    <XAxis key="x" dataKey="season" {...AXIS} interval="preserveStartEnd" padding={view.line ? { left: 20, right: 20 } : undefined} />,
    <YAxis key="y" {...AXIS} axisLine={false} width={48} domain={view.line ? ['auto', 'auto'] : undefined} tickFormatter={(v: number) => v.toLocaleString('en-US')} />,
    <Tooltip key="tip" {...TOOLTIP} formatter={format} />,
  ];

  return (
    <figure>
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 pt-4">
        <Segmented label="Chart statistic" value={view.id} options={views.map((v) => ({ value: v.id, label: v.label }))} onChange={setViewId} className="w-full sm:w-auto" />
        {!single ? (
          <div className="flex gap-4 text-sm">
            {metrics.map((m, i) => (
              <span key={m.id} className="flex items-center gap-1.5">
                <span aria-hidden className="size-3 rounded-[2px]" style={{ background: SERIES[i].color }} />
                {m.label}
              </span>
            ))}
          </div>
        ) : null}
      </div>
      <div className="h-64 px-2 pt-2 md:h-80" role="group" aria-label={`${name}: ${metrics.map((m) => m.label).join(' and ')} by season. ${summary} Full values are in the season table.`}>
        <ResponsiveContainer width="100%" height="100%">
          {view.line ? (
            <LineChart data={rows} margin={margin} accessibilityLayer>
              {axes}
              <Line dataKey={metrics[0].id} name={metrics[0].label} stroke={SERIES[0].color} strokeWidth={2.5} dot={{ r: 4, fill: 'hsl(var(--card))', strokeWidth: 2.5 }} activeDot={{ r: 6 }} isAnimationActive={false} />
            </LineChart>
          ) : (
            <BarChart data={rows} margin={margin} accessibilityLayer barCategoryGap="22%">
              {axes}
              <ReferenceLine y={0} stroke="hsl(var(--muted-foreground))" />
              {metrics.map((m, i) => (
                <Bar key={m.id} dataKey={m.id} name={m.label} fill={SERIES[i].color} radius={[2, 2, 0, 0]} maxBarSize={56} isAnimationActive={false}>
                  {single ? rows.map((row) => <Cell key={row.season} fillOpacity={row === top ? 1 : 0.5} />) : null}
                  {single && rows.length <= 7 ? (
                    <LabelList dataKey={m.id} position="top" fill="hsl(var(--foreground))" fontSize={12} fontFamily="var(--app-font-mono)" formatter={(v: unknown) => (typeof v === 'number' ? showValue(m, v) : '')} />
                  ) : null}
                </Bar>
              ))}
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>
      <figcaption className="px-4 pb-4 pt-2 text-[15px] text-muted-foreground">
        {summary}
        {view.line ? ' The vertical axis does not start at zero.' : ''}
      </figcaption>
    </figure>
  );
}
