'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { isLoggedIn, getDashboardStats, getBills } from '@/lib/storage';
import type { Bill } from '@/lib/storage';
import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';
import ChatBot from '@/components/ChatBot';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  CartesianGrid, PieChart, Pie, Cell, Legend,
  LineChart, Line, Area, AreaChart,
} from 'recharts';

export default function DashboardPage() {
  const router = useRouter();
  const [stats, setStats] = useState<ReturnType<typeof getDashboardStats> | null>(null);
  const [recentBills, setRecentBills] = useState<Bill[]>([]);

  useEffect(() => {
    if (!isLoggedIn()) { router.replace('/'); return; }
    setStats(getDashboardStats());
    const bills = getBills()
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 5);
    setRecentBills(bills);
  }, [router]);

  if (!stats) return <div className="loading-overlay"><span className="spin" style={{ fontSize: 40 }}>⟳</span></div>;

  const sym = stats.sym;

  const KPI_CARDS = [
    { icon: '💰', label: 'Total Revenue', value: `${sym}${stats.totalRevenue.toLocaleString('en-IN')}`, sub: 'all paid bills', color: '#10b981' },
    { icon: '📊', label: 'Total Bills', value: stats.totalBills, sub: `${stats.dailyData.reduce((s, d) => s + d.count, 0)} in last 7 days`, color: '#6366f1' },
    { icon: '⏳', label: 'Pending Amount', value: `${sym}${stats.pending.toLocaleString('en-IN')}`, sub: 'awaiting payment', color: '#f59e0b' },
    { icon: '🚨', label: 'Overdue Bills', value: stats.overdue, sub: 'needs attention', color: '#ef4444' },
  ];

  // Custom tooltip for bar chart
  const BarTooltip = ({ active, payload, label }: any) => {
    if (active && payload?.length) {
      return (
        <div style={{ background: 'var(--bg-hover)', border: '1px solid var(--border)', borderRadius: 8, padding: '10px 16px' }}>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 4 }}>{label}</div>
          <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--primary-light)' }}>{sym}{payload[0].value.toLocaleString('en-IN')}</div>
        </div>
      );
    }
    return null;
  };

  // Custom tooltip for daily chart
  const DailyTooltip = ({ active, payload, label }: any) => {
    if (active && payload?.length) {
      return (
        <div style={{ background: 'var(--bg-hover)', border: '1px solid var(--border)', borderRadius: 8, padding: '10px 16px', minWidth: 160 }}>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 6 }}>{label}</div>
          {payload.map((p: any) => (
            <div key={p.dataKey} style={{ fontSize: 13, fontWeight: 600, color: p.color, marginBottom: 3 }}>
              {p.name}: {p.dataKey === 'count' ? p.value + ' bills' : `${sym}${p.value.toLocaleString('en-IN')}`}
            </div>
          ))}
        </div>
      );
    }
    return null;
  };

  // Pie tooltip
  const PieTooltip = ({ active, payload }: any) => {
    if (active && payload?.length) {
      const d = payload[0].payload;
      return (
        <div style={{ background: 'var(--bg-hover)', border: '1px solid var(--border)', borderRadius: 8, padding: '10px 14px' }}>
          <div style={{ color: d.color, fontWeight: 700, fontSize: 14 }}>{d.name}</div>
          <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 2 }}>
            {d.value} bills • {sym}{d.amount?.toLocaleString('en-IN') ?? d.value.toLocaleString('en-IN')}
          </div>
        </div>
      );
    }
    return null;
  };

  const statusBadge = (s: string) => {
    const map: Record<string, string> = { paid: 'badge-success', pending: 'badge-warning', overdue: 'badge-danger' };
    const icons: Record<string, string> = { paid: '✅', pending: '⏳', overdue: '🚨' };
    return <span className={`badge ${map[s] || 'badge-gray'}`}>{icons[s]} {s}</span>;
  };

  return (
    <div className="admin-layout">
      <Sidebar />
      <main className="admin-main">
        <Header
          title="Dashboard"
          subtitle={`Welcome back, Prakash 👋 — ${new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}`}
        />
        <div className="admin-content">

          {/* ── KPI Row ── */}
          <div className="grid-4" style={{ marginBottom: 24 }}>
            {KPI_CARDS.map(k => (
              <div key={k.label} className="kpi-card">
                <div className="kpi-icon" style={{ background: `${k.color}22` }}>
                  <span style={{ fontSize: 26 }}>{k.icon}</span>
                </div>
                <div>
                  <div className="kpi-label">{k.label}</div>
                  <div className="kpi-value">{k.value}</div>
                  <div className="kpi-change up">↑ {k.sub}</div>
                </div>
              </div>
            ))}
          </div>

          {/* ── Today's Summary Banner ── */}
          <div style={{
            background: 'linear-gradient(135deg, rgba(99,102,241,0.15), rgba(245,158,11,0.08))',
            border: '1px solid rgba(99,102,241,0.25)',
            borderRadius: 'var(--radius-md)',
            padding: '18px 28px',
            marginBottom: 24,
            display: 'flex',
            alignItems: 'center',
            gap: 32,
            flexWrap: 'wrap',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ width: 44, height: 44, borderRadius: 12, background: 'rgba(99,102,241,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22 }}>📅</div>
              <div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 1 }}>Today's Summary</div>
                <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 2 }}>{new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 32, flexWrap: 'wrap', flex: 1 }}>
              {[
                { label: 'Bills Created Today', value: stats.todayCount, icon: '🧾', color: 'var(--primary-light)' },
                { label: 'Total Billed Today', value: `${sym}${stats.todayTotal.toLocaleString('en-IN')}`, icon: '💵', color: 'var(--text-primary)' },
                { label: 'Collected Today', value: `${sym}${stats.todayPaid.toLocaleString('en-IN')}`, icon: '✅', color: 'var(--success)' },
              ].map(item => (
                <div key={item.label} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ fontSize: 20 }}>{item.icon}</span>
                  <div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{item.label}</div>
                    <div style={{ fontSize: 18, fontWeight: 700, color: item.color }}>{item.value}</div>
                  </div>
                </div>
              ))}
            </div>
            <button className="btn btn-primary btn-sm" onClick={() => router.push('/billing')}>➕ New Bill</button>
          </div>

          {/* ── Row 1: Bar Chart + Quick Actions ── */}
          <div className="grid-2-1" style={{ marginBottom: 24 }}>
            <div className="card">
              <div className="section-title">📈 Monthly Revenue (Last 6 Months)</div>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={stats.chartData} barSize={30}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="month" tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#94a3b8', fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={v => `${sym}${(v / 1000).toFixed(0)}k`} />
                  <Tooltip content={<BarTooltip />} />
                  <Bar dataKey="revenue" fill="url(#barGrad)" radius={[6, 6, 0, 0]} />
                  <defs>
                    <linearGradient id="barGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#6366f1" />
                      <stop offset="100%" stopColor="#4f46e5" />
                    </linearGradient>
                  </defs>
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="section-title">⚡ Quick Actions</div>
              <button className="btn btn-primary w-full" style={{ justifyContent: 'center' }} onClick={() => router.push('/billing')}>➕ Create New Bill</button>
              <button className="btn btn-outline w-full" style={{ justifyContent: 'center' }} onClick={() => router.push('/customers')}>👥 Add Customer</button>
              <button className="btn btn-outline w-full" style={{ justifyContent: 'center' }} onClick={() => router.push('/products')}>📦 Products</button>
              <button className="btn btn-outline w-full" style={{ justifyContent: 'center' }} onClick={() => router.push('/bills')}>🧾 All Bills</button>
              <div className="divider" />
              <div style={{ background: 'var(--bg-hover)', borderRadius: 10, padding: '12px 14px' }}>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 6 }}>THIS MONTH REVENUE</div>
                <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--success)' }}>{sym}{stats.monthRevenue.toLocaleString('en-IN')}</div>
              </div>
            </div>
          </div>

          {/* ── Row 2: Pie Charts ── */}
          <div className="grid-2" style={{ marginBottom: 24 }}>
            {/* Status Distribution Pie */}
            <div className="card">
              <div className="section-title">🍕 Bill Status Distribution</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
                <ResponsiveContainer width="60%" height={200}>
                  <PieChart>
                    <Pie
                      data={stats.statusPieData}
                      cx="50%" cy="50%"
                      innerRadius={55} outerRadius={85}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {stats.statusPieData.map((entry, i) => (
                        <Cell key={i} fill={entry.color} stroke="transparent" />
                      ))}
                    </Pie>
                    <Tooltip content={<PieTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {stats.statusPieData.map(d => (
                    <div key={d.name} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div style={{ width: 12, height: 12, borderRadius: 3, background: d.color, flexShrink: 0 }} />
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>{d.name}</div>
                        <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{d.value} bills • {sym}{d.amount.toLocaleString('en-IN')}</div>
                      </div>
                      <div style={{ fontSize: 16, fontWeight: 700, color: d.color }}>{d.value}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Revenue Donut */}
            <div className="card">
              <div className="section-title">💹 Revenue Breakdown</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
                <ResponsiveContainer width="60%" height={200}>
                  <PieChart>
                    <Pie
                      data={stats.revenuePieData}
                      cx="50%" cy="50%"
                      innerRadius={55} outerRadius={85}
                      paddingAngle={4}
                      dataKey="value"
                      startAngle={90} endAngle={-270}
                    >
                      {stats.revenuePieData.map((entry, i) => (
                        <Cell key={i} fill={entry.color} stroke="transparent" />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v: number) => [`${sym}${v.toLocaleString('en-IN')}`, '']} />
                  </PieChart>
                </ResponsiveContainer>
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 14 }}>
                  {stats.revenuePieData.map(d => (
                    <div key={d.name}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                        <span style={{ fontSize: 13, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span style={{ width: 10, height: 10, borderRadius: 2, background: d.color, display: 'inline-block' }} />
                          {d.name}
                        </span>
                        <span style={{ fontSize: 13, fontWeight: 700, color: d.color }}>{sym}{d.value.toLocaleString('en-IN')}</span>
                      </div>
                      <div style={{ height: 6, borderRadius: 3, background: 'var(--bg-hover)', overflow: 'hidden' }}>
                        <div style={{ height: '100%', background: d.color, borderRadius: 3, width: `${(d.value / (stats.totalRevenue + stats.pending + 1)) * 100}%`, transition: 'width 1s ease' }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* ── Row 3: Bill Flow Stages + Daily Chart ── */}
          <div className="grid-2-1" style={{ marginBottom: 24 }}>

            {/* Daily chart — per-day bills count + total */}
            <div className="card">
              <div className="section-title">📆 Last 7 Days — Bill Count & Amount</div>
              <ResponsiveContainer width="100%" height={200}>
                <AreaChart data={stats.dailyData}>
                  <defs>
                    <linearGradient id="areaTotal" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="areaPaid" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="label" tick={{ fill: '#94a3b8', fontSize: 10 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#94a3b8', fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={v => `${sym}${(v / 1000).toFixed(0)}k`} />
                  <Tooltip content={<DailyTooltip />} />
                  <Area type="monotone" dataKey="total" name="Total Billed" stroke="#6366f1" fill="url(#areaTotal)" strokeWidth={2} />
                  <Area type="monotone" dataKey="paid" name="Collected" stroke="#10b981" fill="url(#areaPaid)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            {/* Bill Flow Funnel / Flowchart */}
            <div className="card">
              <div className="section-title">🔄 Bill Flow</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 0, position: 'relative' }}>
                {stats.flowData.map((item, i) => {
                  const pct = stats.flowData[0].count > 0 ? Math.round((item.count / stats.flowData[0].count) * 100) : 0;
                  const width = i === 0 ? 100 : Math.max(pct, 12);
                  return (
                    <div key={item.stage} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'relative' }}>
                      {/* Arrow */}
                      {i > 0 && (
                        <div style={{ fontSize: 14, color: 'var(--text-muted)', marginBottom: 2 }}>▼</div>
                      )}
                      {/* Stage Bar */}
                      <div style={{
                        width: `${width}%`,
                        background: `${item.color}22`,
                        border: `1px solid ${item.color}55`,
                        borderRadius: 8,
                        padding: '10px 16px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginBottom: i < stats.flowData.length - 1 ? 2 : 0,
                        transition: 'width 0.5s ease',
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <div style={{ width: 8, height: 8, borderRadius: '50%', background: item.color }} />
                          <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>{item.stage}</span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span style={{ fontSize: 18, fontWeight: 800, color: item.color }}>{item.count}</span>
                          {i > 0 && <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>{pct}%</span>}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* ── Daily Bill Table ── */}
          <div className="card" style={{ marginBottom: 24 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
              <div className="section-title" style={{ marginBottom: 0 }}>📋 Per-Day Bill Summary (Last 7 Days)</div>
              <button className="btn btn-ghost btn-sm" onClick={() => router.push('/bills')}>Filter Bills →</button>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th style={{ textAlign: 'center' }}>Bills Created</th>
                    <th style={{ textAlign: 'right' }}>Total Billed</th>
                    <th style={{ textAlign: 'right' }}>Collected</th>
                    <th style={{ textAlign: 'right' }}>Outstanding</th>
                    <th style={{ textAlign: 'center' }}>Collection Rate</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.dailyData.map(day => {
                    const outstanding = day.total - day.paid;
                    const rate = day.total > 0 ? Math.round((day.paid / day.total) * 100) : 0;
                    const isToday = day.date === new Date().toISOString().split('T')[0];
                    return (
                      <tr key={day.date} style={{ background: isToday ? 'rgba(99,102,241,0.05)' : undefined }}>
                        <td>
                          <div style={{ fontWeight: isToday ? 700 : 400, color: isToday ? 'var(--primary-light)' : 'var(--text-primary)' }}>
                            {day.label} {isToday && <span className="badge badge-info" style={{ fontSize: 9, marginLeft: 4 }}>Today</span>}
                          </div>
                          <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{day.date}</div>
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          {day.count > 0
                            ? <span style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: 16 }}>{day.count}</span>
                            : <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>—</span>}
                        </td>
                        <td style={{ textAlign: 'right', fontWeight: 600, color: 'var(--text-primary)' }}>
                          {day.total > 0 ? `${sym}${day.total.toLocaleString('en-IN')}` : '—'}
                        </td>
                        <td style={{ textAlign: 'right', color: 'var(--success)', fontWeight: 600 }}>
                          {day.paid > 0 ? `${sym}${day.paid.toLocaleString('en-IN')}` : '—'}
                        </td>
                        <td style={{ textAlign: 'right', color: outstanding > 0 ? 'var(--warning)' : 'var(--text-muted)' }}>
                          {outstanding > 0 ? `${sym}${outstanding.toLocaleString('en-IN')}` : '—'}
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          {day.total > 0 ? (
                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3 }}>
                              <span style={{ fontSize: 13, fontWeight: 700, color: rate === 100 ? 'var(--success)' : rate > 0 ? 'var(--warning)' : 'var(--text-muted)' }}>{rate}%</span>
                              <div style={{ width: 60, height: 5, borderRadius: 3, background: 'var(--bg-hover)', overflow: 'hidden' }}>
                                <div style={{ height: '100%', background: rate === 100 ? 'var(--success)' : rate > 0 ? 'var(--warning)' : 'transparent', width: `${rate}%`, borderRadius: 3 }} />
                              </div>
                            </div>
                          ) : <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>—</span>}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* ── Recent Bills ── */}
          <div className="card">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
              <div className="section-title" style={{ marginBottom: 0 }}>🧾 Recent Bills</div>
              <button className="btn btn-ghost btn-sm" onClick={() => router.push('/bills')}>View All →</button>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Bill No</th>
                    <th>Customer</th>
                    <th>Date</th>
                    <th>Amount</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {recentBills.length === 0 && (
                    <tr><td colSpan={6} style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>No bills yet. Create your first bill!</td></tr>
                  )}
                  {recentBills.map(bill => (
                    <tr key={bill.id}>
                      <td className="td-name">{bill.billNumber}</td>
                      <td>{bill.customer.name}</td>
                      <td style={{ color: 'var(--text-muted)' }}>{bill.date}</td>
                      <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{sym}{bill.total.toLocaleString('en-IN')}</td>
                      <td>{statusBadge(bill.status)}</td>
                      <td>
                        <button className="btn btn-ghost btn-sm" onClick={() => router.push(`/bills/${bill.id}`)}>View</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      </main>
      <ChatBot />
    </div>
  );
}
