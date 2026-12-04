'use client';

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { OverviewMetrics } from '@/services/analytics';

const PERF_COLORS: Record<string, string> = {
  Excellent: '#10B981',
  Good: '#3B82F6',
  Average: '#64748B',
  'Needs Improvement': '#F59E0B',
  Critical: '#F43F5E',
  Unavailable: '#CBD5E1',
};

const STATUS_COLORS: Record<string, string> = {
  Active: '#10B981',
  'On Hold': '#F59E0B',
  'On Break': '#3B82F6',
  Completed: '#0EA5E9',
  Dropped: '#F43F5E',
};

function EmptyChart({ message }: { message: string }) {
  return (
    <div className="flex h-64 items-center justify-center rounded-lg border border-dashed border-slate-200 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
      {message}
    </div>
  );
}

export function PerformanceDistributionChart({
  data,
}: {
  data: OverviewMetrics['performanceDistribution'];
}) {
  const nonZero = data.filter((d) => d.count > 0);
  return (
    <Card>
      <CardHeader>
        <CardTitle>Student Performance Distribution</CardTitle>
        <CardDescription>
          Rule-based categorization from examination pass rate & review presence
        </CardDescription>
      </CardHeader>
      <CardContent>
        {nonZero.length === 0 ? (
          <EmptyChart message="No performance metrics available in current sample." />
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data} layout="vertical" margin={{ left: 24, right: 16, top: 8, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis
                  dataKey="category"
                  type="category"
                  width={120}
                  tick={{ fontSize: 11, fill: '#475569' }}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #E2E8F0',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" name="Students" radius={[0, 6, 6, 0]}>
                  {data.map((entry) => (
                    <Cell key={entry.category} fill={PERF_COLORS[entry.category] ?? '#94A3B8'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function PapVsUpfrontChart({
  data,
}: {
  data: OverviewMetrics['papVsUpfront'];
}) {
  const percentMetrics = data.filter((d) => d.unit === 'percent');
  return (
    <Card>
      <CardHeader>
        <CardTitle>PAP vs Upfront Performance Comparison</CardTitle>
        <CardDescription>
          Percentage comparison across pass rate, fail rate, attendance, holds, and reviews
        </CardDescription>
      </CardHeader>
      <CardContent>
        {percentMetrics.length === 0 ? (
          <EmptyChart message="No PAP vs Upfront comparison data available." />
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={percentMetrics} margin={{ left: 0, right: 12, top: 8, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="metric" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip
                  formatter={(value) => (value === null ? 'Unavailable' : `${value}%`)}
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #E2E8F0',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="pap" name="PAP" fill="#3B82F6" radius={[4, 4, 0, 0]} />
                <Bar dataKey="upfront" name="Upfront" fill="#10B981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function MonthlyTrendsChart({
  data,
}: {
  data: OverviewMetrics['monthlyTrends'];
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Monthly Performance Trends</CardTitle>
        <CardDescription>
          Examination pass rate and review completion rate over recent months
        </CardDescription>
      </CardHeader>
      <CardContent>
        {data.length === 0 ? (
          <EmptyChart message="No dated review or examination records available." />
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data} margin={{ left: 0, right: 12, top: 8, bottom: 8 }}>
                <defs>
                  <linearGradient id="passGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#3B82F6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip
                  formatter={(value) => (value === null ? 'N/A' : `${value}%`)}
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #E2E8F0',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Area
                  type="monotone"
                  dataKey="examPassRate"
                  name="Pass Rate %"
                  stroke="#10B981"
                  strokeWidth={2}
                  fill="url(#passGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="reviewCompletionRate"
                  name="Completion Rate %"
                  stroke="#3B82F6"
                  strokeWidth={2}
                  fill="url(#revGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function StatusDistributionChart({
  data,
}: {
  data: OverviewMetrics['statusDistribution'];
}) {
  const nonZero = data.filter((d) => d.count > 0);
  return (
    <Card>
      <CardHeader>
        <CardTitle>Student Status Distribution</CardTitle>
        <CardDescription>
          Active, On Hold, On Break, Completed, and Dropped breakdown
        </CardDescription>
      </CardHeader>
      <CardContent>
        {nonZero.length === 0 ? (
          <EmptyChart message="No student status records available." />
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={nonZero}
                  dataKey="count"
                  nameKey="status"
                  cx="50%"
                  cy="50%"
                  innerRadius={56}
                  outerRadius={88}
                  paddingAngle={2}
                >
                  {nonZero.map((entry) => (
                    <Cell key={entry.status} fill={STATUS_COLORS[entry.status] ?? '#94A3B8'} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #E2E8F0',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
