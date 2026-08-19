import { useEffect, useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../../../infrastructure/api.js';
import AlertBanner from '../../components/AlertBanner.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import LoadingState from '../../components/LoadingState.jsx';

function StatCard({ label, value, hint }) {
  return (
    <div className="pv-card">
      <p className="text-xs font-medium uppercase tracking-wide text-navy-400">{label}</p>
      <p className="mt-2 text-2xl font-bold text-navy-900">{value}</p>
      {hint ? <p className="mt-1 text-xs text-navy-400">{hint}</p> : null}
    </div>
  );
}

function ChartCard({ title, subtitle, children, empty }) {
  return (
    <section className="pv-card">
      <h2 className="text-sm font-semibold text-navy-900">{title}</h2>
      {subtitle ? <p className="mt-1 text-xs text-navy-400">{subtitle}</p> : null}
      <div className="mt-4 h-64">{empty ? empty : children}</div>
    </section>
  );
}

export default function AdminAnalyticsPage() {
  const [analytics, setAnalytics] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api
      .get('/staff/analytics')
      .then((data) => {
        if (active) setAnalytics(data.analytics);
      })
      .catch((err) => {
        if (active) setError(err.message);
      });
    return () => {
      active = false;
    };
  }, []);

  const topicMax = useMemo(() => {
    if (!analytics?.topicDistribution?.length) return 1;
    return Math.max(...analytics.topicDistribution.map((t) => t.count), 1);
  }, [analytics]);

  function exportCsv() {
    if (!analytics) return;
    const lines = [
      'section,label,value',
      `summary,totalFeedback,${analytics.totalFeedback}`,
      `summary,avgSatisfaction,${analytics.avgSatisfaction ?? ''}`,
      `summary,avgResponseHours,${analytics.avgResponseHours ?? ''}`,
      `summary,respondedCount,${analytics.respondedCount}`,
      ...analytics.satisfactionByMonth.map(
        (r) => `satisfactionByMonth,${r.month},${r.avgSatisfaction}`
      ),
      ...analytics.volumeByMonth.map((r) => `volumeByMonth,${r.month},${r.count}`),
      ...analytics.responseTimeByMonth.map(
        (r) => `responseTimeByMonth,${r.month},${r.avgHours}`
      ),
      ...analytics.topicDistribution.map((r) => `topic,${r.category},${r.count}`),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'parentvoice-analytics.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  if (error) {
    return (
      <div className="mx-auto max-w-6xl">
        <AlertBanner message={error} />
      </div>
    );
  }

  if (!analytics) return <LoadingState label="Loading analytics…" />;

  const hasFeedback = analytics.totalFeedback > 0;

  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="pv-page-title">Feedback analytics</h1>
          <p className="mt-1 text-sm text-navy-400">
            How parent sentiment and response times are moving across the academic year.
          </p>
        </div>
        <button
          type="button"
          className="pv-btn-secondary w-full sm:w-auto"
          onClick={exportCsv}
          disabled={!hasFeedback}
        >
          <Download className="h-4 w-4" aria-hidden="true" /> Export CSV
        </button>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total feedback" value={analytics.totalFeedback} />
        <StatCard
          label="Avg. satisfaction"
          value={analytics.avgSatisfaction == null ? '—' : `${analytics.avgSatisfaction} / 5`}
        />
        <StatCard
          label="Average response time"
          value={
            analytics.avgResponseHours == null ? '—' : `${analytics.avgResponseHours} hrs`
          }
          hint={
            analytics.respondedCount
              ? `Based on ${analytics.respondedCount} replied items`
              : 'No replied items yet'
          }
        />
        <StatCard
          label="Resolved"
          value={analytics.statusBreakdown?.resolved || 0}
          hint={`New: ${analytics.statusBreakdown?.new || 0} · In review: ${analytics.statusBreakdown?.in_review || 0}`}
        />
      </div>

      {!hasFeedback ? (
        <div className="mt-6">
          <EmptyState
            title="No analytics data yet"
            description="Charts will populate after parents submit feedback and staff begin responding."
          />
        </div>
      ) : (
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <ChartCard
            title="Average satisfaction"
            subtitle="Mean rating out of 5, by Nepali month."
            empty={
              analytics.satisfactionByMonth.length ? null : (
                <EmptyState title="No satisfaction trend yet" />
              )
            }
          >
            {analytics.satisfactionByMonth.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={analytics.satisfactionByMonth} margin={{ top: 8, right: 8, left: -12, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EFE8DF" />
                  <XAxis
                    dataKey="month"
                    tick={{ fontSize: 10, fill: '#4F6E96' }}
                    interval={0}
                    angle={-30}
                    textAnchor="end"
                    height={50}
                  />
                  <YAxis domain={[1, 5]} tick={{ fontSize: 11, fill: '#4F6E96' }} width={32} />
                  <Tooltip />
                  <Line
                    type="monotone"
                    dataKey="avgSatisfaction"
                    stroke="#0D2644"
                    strokeWidth={2}
                    dot={{ r: 3, fill: '#0D2644' }}
                    name="Avg satisfaction"
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : null}
          </ChartCard>

          <ChartCard
            title="Responses received"
            subtitle="Submissions per month from guardians."
            empty={
              analytics.volumeByMonth.length ? null : (
                <EmptyState title="No volume data yet" />
              )
            }
          >
            {analytics.volumeByMonth.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.volumeByMonth} margin={{ top: 8, right: 8, left: -12, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EFE8DF" />
                  <XAxis
                    dataKey="month"
                    tick={{ fontSize: 10, fill: '#4F6E96' }}
                    interval={0}
                    angle={-30}
                    textAnchor="end"
                    height={50}
                  />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#4F6E96' }} width={32} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#16385D" radius={[4, 4, 0, 0]} name="Submissions" />
                </BarChart>
              </ResponsiveContainer>
            ) : null}
          </ChartCard>

          <ChartCard
            title="Response-time trend"
            subtitle="Average hours from submission to first public reply."
            empty={
              analytics.responseTimeByMonth.length ? null : (
                <EmptyState
                  title="No response-time data yet"
                  description="This chart appears after staff send public replies."
                />
              )
            }
          >
            {analytics.responseTimeByMonth.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={analytics.responseTimeByMonth} margin={{ top: 8, right: 8, left: -12, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EFE8DF" />
                  <XAxis
                    dataKey="month"
                    tick={{ fontSize: 10, fill: '#4F6E96' }}
                    interval={0}
                    angle={-30}
                    textAnchor="end"
                    height={50}
                  />
                  <YAxis tick={{ fontSize: 11, fill: '#4F6E96' }} width={32} />
                  <Tooltip />
                  <Line
                    type="monotone"
                    dataKey="avgHours"
                    stroke="#1F4675"
                    strokeWidth={2}
                    dot={{ r: 3, fill: '#1F4675' }}
                    name="Avg hours"
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : null}
          </ChartCard>

          <ChartCard title="Topic distribution" subtitle="Feedback volume by category.">
            {analytics.topicDistribution.length ? (
              <ul className="space-y-3 overflow-y-auto pr-1" style={{ maxHeight: '100%' }}>
                {analytics.topicDistribution.map((topic) => (
                  <li key={topic.category}>
                    <div className="mb-1 flex justify-between gap-2 text-xs">
                      <span className="text-navy-700">{topic.category}</span>
                      <span className="font-semibold text-navy-900">{topic.count}</span>
                    </div>
                    <div className="h-2.5 overflow-hidden rounded-full bg-cream-200">
                      <div
                        className="h-full rounded-full bg-navy-700"
                        style={{ width: `${(topic.count / topicMax) * 100}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState title="No topic data yet" />
            )}
          </ChartCard>
        </div>
      )}
    </div>
  );
}
