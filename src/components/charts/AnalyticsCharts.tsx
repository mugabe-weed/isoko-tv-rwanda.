import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useLanguage } from '../../contexts/LanguageContext';
import type { AnalyticsSnapshot } from '../../services/analyticsService';

interface AnalyticsChartsProps {
  snapshot: AnalyticsSnapshot;
}

const PIE_COLORS = ['#171717', '#B08B45', '#737373'];

export function AnalyticsCharts({ snapshot }: AnalyticsChartsProps) {
  const { t } = useLanguage();

  return (
    <div className="space-y-6">
      {/* Traffic & Video Click Engagement */}
      <div className="bg-[#FFFFFF] border border-[#171717]/12 rounded-sm p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-xl font-semibold text-[#171717]">
              {t.analyticsPage.trafficTitle}
            </h3>
            <p className="text-xs text-[#525252]">{t.analyticsPage.trafficSubtitle}</p>
          </div>
          <div className="flex items-center gap-4 text-xs text-[#292929]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#B08B45]" />
              {t.analyticsPage.visitorsLegend}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#171717]" />
              {t.analyticsPage.clicksLegend}
            </span>
          </div>
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={snapshot.trafficSeries} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="goldGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#B08B45" stopOpacity={0.32} />
                  <stop offset="95%" stopColor="#B08B45" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="inkGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#171717" stopOpacity={0.22} />
                  <stop offset="95%" stopColor="#171717" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(23,23,23,0.08)" />
              <XAxis dataKey="date" stroke="#525252" fontSize={12} tickLine={false} />
              <YAxis stroke="#525252" fontSize={12} tickLine={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#FFFFFF',
                  borderColor: 'rgba(23,23,23,0.16)',
                  borderRadius: '2px',
                  fontSize: '12px',
                  color: '#171717',
                }}
              />
              <Area
                type="monotone"
                dataKey="visitors"
                name={t.analyticsPage.visitorsLabel}
                stroke="#B08B45"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#goldGrad)"
              />
              <Area
                type="monotone"
                dataKey="videoClicks"
                name={t.analyticsPage.videoClicksLabel}
                stroke="#171717"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#inkGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Category Distribution & Device Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-[#FFFFFF] border border-[#171717]/12 rounded-sm p-5 sm:p-6 space-y-4">
          <div>
            <h3 className="font-display text-xl font-semibold text-[#171717]">
              {t.analyticsPage.categoryChartTitle}
            </h3>
            <p className="text-xs text-[#525252]">{t.analyticsPage.categoryChartSubtitle}</p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={snapshot.categoryBreakdown}
                margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(23,23,23,0.08)" />
                <XAxis dataKey="name" stroke="#525252" fontSize={11} tickLine={false} />
                <YAxis stroke="#525252" fontSize={12} tickLine={false} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: 'rgba(23,23,23,0.16)',
                    borderRadius: '2px',
                    fontSize: '12px',
                    color: '#171717',
                  }}
                />
                <Bar dataKey="count" name={t.analyticsPage.videosLabel} fill="#171717" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-[#FFFFFF] border border-[#171717]/12 rounded-sm p-5 sm:p-6 space-y-4">
          <div>
            <h3 className="font-display text-xl font-semibold text-[#171717]">
              {t.analyticsPage.deviceChartTitle}
            </h3>
            <p className="text-xs text-[#525252]">{t.analyticsPage.deviceChartSubtitle}</p>
          </div>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={snapshot.deviceDistribution}
                  dataKey="percentage"
                  nameKey="device"
                  cx="50%"
                  cy="50%"
                  innerRadius={48}
                  outerRadius={78}
                  paddingAngle={3}
                >
                  {snapshot.deviceDistribution.map((entry, idx) => (
                    <Cell key={entry.device} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value) => `${value}%`}
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: 'rgba(23,23,23,0.16)',
                    borderRadius: '2px',
                    fontSize: '12px',
                    color: '#171717',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex items-center justify-center gap-5 text-xs text-[#292929]">
            {snapshot.deviceDistribution.map((d, idx) => (
              <span key={d.device} className="inline-flex items-center gap-1.5 tabular-nums">
                <span
                  className="w-2.5 h-2.5 rounded-sm"
                  style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                />
                {d.device} ({d.percentage}%)
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
