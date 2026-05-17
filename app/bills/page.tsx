'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { isLoggedIn, getBills, deleteBill, getSettings, updateBill } from '@/lib/storage';
import type { Bill } from '@/lib/storage';
import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';
import ChatBot from '@/components/ChatBot';
import { downloadAllBillsXLS, downloadBillXLS } from '@/lib/excel';
import { downloadBillPDF } from '@/lib/pdf';

// ── Date range helpers ──────────────────────────────────────
type DateRange = 'all' | 'today' | 'yesterday' | 'week' | 'month' | 'last30' | 'custom';

const getDateRange = (range: DateRange, from: string, to: string): { start: string; end: string } | null => {
  const fmt = (d: Date) => d.toISOString().split('T')[0];
  const now = new Date();
  if (range === 'all') return null;
  if (range === 'today') { const t = fmt(now); return { start: t, end: t }; }
  if (range === 'yesterday') {
    const y = new Date(now); y.setDate(y.getDate() - 1); const d = fmt(y);
    return { start: d, end: d };
  }
  if (range === 'week') {
    const start = new Date(now); start.setDate(start.getDate() - 6);
    return { start: fmt(start), end: fmt(now) };
  }
  if (range === 'month') {
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    return { start: fmt(start), end: fmt(now) };
  }
  if (range === 'last30') {
    const start = new Date(now); start.setDate(start.getDate() - 29);
    return { start: fmt(start), end: fmt(now) };
  }
  if (range === 'custom' && from && to) return { start: from, end: to };
  return null;
};

const DATE_RANGE_OPTIONS: { key: DateRange; label: string }[] = [
  { key: 'all', label: '📋 All Time' },
  { key: 'today', label: '📅 Today' },
  { key: 'yesterday', label: '🕐 Yesterday' },
  { key: 'week', label: '📆 Last 7 Days' },
  { key: 'month', label: '🗓️ This Month' },
  { key: 'last30', label: '📊 Last 30 Days' },
  { key: 'custom', label: '🔧 Custom' },
];

export default function BillsPage() {
  const router = useRouter();
  const [bills, setBills] = useState<Bill[]>([]);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [dateRange, setDateRange] = useState<DateRange>('all');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [sym, setSym] = useState('₹');
  const [toast, setToast] = useState('');
  const [deleting, setDeleting] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<'date-desc' | 'date-asc' | 'amount-desc' | 'amount-asc'>('date-desc');

  const load = () => {
    setBills(getBills());
    setSym(getSettings().currencySymbol);
  };

  useEffect(() => {
    if (!isLoggedIn()) { router.replace('/'); return; }
    load();
  }, [router]);

  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(''), 3000); };

  // Apply all filters
  const filtered = (() => {
    let list = [...bills];

    // Date range filter
    const range = getDateRange(dateRange, customFrom, customTo);
    if (range) {
      list = list.filter(b => {
        const d = b.date || b.createdAt.split('T')[0];
        return d >= range.start && d <= range.end;
      });
    }

    // Status filter
    if (filterStatus !== 'all') list = list.filter(b => b.status === filterStatus);

    // Search
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(b =>
        b.billNumber.toLowerCase().includes(q) ||
        b.customer.name.toLowerCase().includes(q) ||
        b.customer.phone.includes(q)
      );
    }

    // Sort
    list.sort((a, b) => {
      if (sortBy === 'date-desc') return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      if (sortBy === 'date-asc') return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      if (sortBy === 'amount-desc') return b.total - a.total;
      if (sortBy === 'amount-asc') return a.total - b.total;
      return 0;
    });

    return list;
  })();

  const handleDelete = (id: string, billNum: string) => {
    if (!confirm(`Delete bill ${billNum}? This cannot be undone.`)) return;
    setDeleting(id);
    setTimeout(() => { deleteBill(id); load(); setDeleting(null); showToast(`🗑️ ${billNum} deleted`); }, 400);
  };

  const handleStatusChange = (id: string, status: Bill['status']) => {
    updateBill(id, { status });
    load();
    showToast('✅ Status updated');
  };

  // Filtered summary
  const totalPaid = filtered.filter(b => b.status === 'paid').reduce((s, b) => s + b.total, 0);
  const totalPending = filtered.filter(b => b.status === 'pending').reduce((s, b) => s + b.total, 0);
  const totalAmount = filtered.reduce((s, b) => s + b.total, 0);

  const statusBadge = (s: string) => {
    const map: Record<string, string> = { paid: 'badge-success', pending: 'badge-warning', overdue: 'badge-danger' };
    const icons: Record<string, string> = { paid: '✅', pending: '⏳', overdue: '🚨' };
    return <span className={`badge ${map[s] || 'badge-gray'}`}>{icons[s]} {s}</span>;
  };

  const clearFilters = () => { setSearch(''); setFilterStatus('all'); setDateRange('all'); setCustomFrom(''); setCustomTo(''); };
  const hasFilters = search || filterStatus !== 'all' || dateRange !== 'all';

  return (
    <div className="admin-layout">
      <Sidebar />
      <main className="admin-main">
        <Header title="All Bills" subtitle="Manage, filter and download your invoices" />
        <div className="admin-content">

          {/* ── Summary KPIs ── */}
          <div className="grid-4" style={{ marginBottom: 20 }}>
            {[
              { icon: '🧾', label: 'Showing Bills', value: filtered.length, color: '#6366f1' },
              { icon: '💵', label: 'Total Amount', value: `${sym}${totalAmount.toLocaleString('en-IN')}`, color: '#94a3b8' },
              { icon: '✅', label: 'Paid', value: `${sym}${totalPaid.toLocaleString('en-IN')}`, color: '#10b981' },
              { icon: '⏳', label: 'Pending', value: `${sym}${totalPending.toLocaleString('en-IN')}`, color: '#f59e0b' },
            ].map(k => (
              <div key={k.label} className="kpi-card">
                <div className="kpi-icon" style={{ background: `${k.color}22` }}>
                  <span style={{ fontSize: 22 }}>{k.icon}</span>
                </div>
                <div>
                  <div className="kpi-label">{k.label}</div>
                  <div style={{ fontSize: 18, fontWeight: 700, color: k.color }}>{k.value}</div>
                </div>
              </div>
            ))}
          </div>

          {/* ── Date Range Chips ── */}
          <div className="card" style={{ marginBottom: 16, padding: '16px 20px' }}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: dateRange === 'custom' ? 14 : 0 }}>
              {DATE_RANGE_OPTIONS.map(opt => (
                <button
                  key={opt.key}
                  onClick={() => setDateRange(opt.key)}
                  className={`btn btn-sm ${dateRange === opt.key ? 'btn-primary' : 'btn-outline'}`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {/* Custom date pickers */}
            {dateRange === 'custom' && (
              <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap', marginTop: 12 }}>
                <div className="form-group" style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <label className="form-label" style={{ margin: 0, whiteSpace: 'nowrap' }}>From</label>
                  <input className="form-input" type="date" value={customFrom} onChange={e => setCustomFrom(e.target.value)} style={{ width: 160 }} />
                </div>
                <div className="form-group" style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <label className="form-label" style={{ margin: 0, whiteSpace: 'nowrap' }}>To</label>
                  <input className="form-input" type="date" value={customTo} onChange={e => setCustomTo(e.target.value)} style={{ width: 160 }} />
                </div>
              </div>
            )}
          </div>

          {/* ── Search, Status, Sort, Export ── */}
          <div className="card">
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', marginBottom: 20 }}>
              <div className="search-wrap" style={{ flex: 1, minWidth: 180 }}>
                <span className="search-icon">🔍</span>
                <input className="form-input" placeholder="Search bill no., customer..." value={search} onChange={e => setSearch(e.target.value)} style={{ paddingLeft: 40, width: '100%' }} />
              </div>

              <select className="form-select" style={{ width: 150 }} value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
                <option value="all">All Status</option>
                <option value="paid">✅ Paid</option>
                <option value="pending">⏳ Pending</option>
                <option value="overdue">🚨 Overdue</option>
              </select>

              <select className="form-select" style={{ width: 168 }} value={sortBy} onChange={e => setSortBy(e.target.value as any)}>
                <option value="date-desc">📅 Newest First</option>
                <option value="date-asc">📅 Oldest First</option>
                <option value="amount-desc">💰 High Amount</option>
                <option value="amount-asc">💰 Low Amount</option>
              </select>

              {hasFilters && (
                <button className="btn btn-ghost btn-sm" onClick={clearFilters} style={{ color: 'var(--danger)' }}>✕ Clear</button>
              )}

              <button className="btn btn-success btn-sm" onClick={() => { downloadAllBillsXLS(); showToast('📥 Downloading all bills as Excel...'); }}>
                📊 Export All XLS
              </button>
              <button className="btn btn-primary btn-sm" onClick={() => router.push('/billing')}>➕ New Bill</button>
            </div>

            {/* Result count */}
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 12 }}>
              Showing <b style={{ color: 'var(--text-primary)' }}>{filtered.length}</b> of {bills.length} bills
              {hasFilters && <span> • <button style={{ background: 'none', border: 'none', color: 'var(--primary-light)', cursor: 'pointer', fontSize: 12 }} onClick={clearFilters}>Clear all filters</button></span>}
            </div>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Bill No</th>
                    <th>Customer</th>
                    <th>Date</th>
                    <th>Due Date</th>
                    <th>Amount</th>
                    <th>Status</th>
                    <th>Change Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.length === 0 && (
                    <tr><td colSpan={8}>
                      <div className="empty-state">
                        <div className="empty-state-icon">🧾</div>
                        <h3>No bills found</h3>
                        <p>{hasFilters ? 'Try adjusting filters or date range' : 'Create your first bill!'}</p>
                        {hasFilters
                          ? <button className="btn btn-outline" onClick={clearFilters}>✕ Clear Filters</button>
                          : <button className="btn btn-primary" onClick={() => router.push('/billing')}>➕ Create Bill</button>
                        }
                      </div>
                    </td></tr>
                  )}
                  {filtered.map(bill => {
                    const isToday = bill.date === new Date().toISOString().split('T')[0];
                    return (
                      <tr key={bill.id} style={{ opacity: deleting === bill.id ? 0.4 : 1, transition: 'opacity 0.3s' }}>
                        <td>
                          <div className="td-name" style={{ cursor: 'pointer', color: 'var(--primary-light)' }} onClick={() => router.push(`/bills/${bill.id}`)}>
                            {bill.billNumber}
                          </div>
                          {isToday && <span className="badge badge-info" style={{ fontSize: 9 }}>Today</span>}
                        </td>
                        <td>
                          <div style={{ fontWeight: 500 }}>{bill.customer.name}</div>
                          <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{bill.customer.phone}</div>
                        </td>
                        <td style={{ color: 'var(--text-muted)', fontSize: 13 }}>{bill.date}</td>
                        <td style={{ color: bill.status === 'overdue' ? 'var(--danger)' : 'var(--text-muted)', fontSize: 13 }}>{bill.dueDate}</td>
                        <td style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{sym}{bill.total.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                        <td>{statusBadge(bill.status)}</td>
                        <td>
                          <select className="form-select" style={{ fontSize: 12, padding: '5px 8px', width: 120 }} value={bill.status} onChange={e => handleStatusChange(bill.id, e.target.value as Bill['status'])}>
                            <option value="pending">⏳ Pending</option>
                            <option value="paid">✅ Paid</option>
                            <option value="overdue">🚨 Overdue</option>
                          </select>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: 4 }}>
                            <button className="btn btn-ghost btn-sm" title="View" onClick={() => router.push(`/bills/${bill.id}`)}>👁️</button>
                            <button className="btn btn-ghost btn-sm" title="PDF" onClick={() => { downloadBillPDF(bill); showToast(`📄 ${bill.billNumber} PDF...`); }}>📄</button>
                            <button className="btn btn-ghost btn-sm" title="XLS" onClick={() => { downloadBillXLS(bill); showToast(`📊 ${bill.billNumber} XLS...`); }}>📊</button>
                            <button className="btn btn-ghost btn-sm" title="Delete" style={{ color: 'var(--danger)' }} onClick={() => handleDelete(bill.id, bill.billNumber)}>🗑️</button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Footer summary */}
            {filtered.length > 0 && (
              <div style={{ display: 'flex', gap: 24, justifyContent: 'flex-end', marginTop: 14, paddingTop: 14, borderTop: '1px solid var(--border-light)', flexWrap: 'wrap' }}>
                <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                  Total: <b style={{ color: 'var(--text-primary)' }}>{sym}{totalAmount.toLocaleString('en-IN')}</b>
                </span>
                <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                  Paid: <b style={{ color: 'var(--success)' }}>{sym}{totalPaid.toLocaleString('en-IN')}</b>
                </span>
                <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                  Pending: <b style={{ color: 'var(--warning)' }}>{sym}{totalPending.toLocaleString('en-IN')}</b>
                </span>
              </div>
            )}
          </div>
        </div>
      </main>
      {toast && <div className="toast">{toast}</div>}
      <ChatBot />
    </div>
  );
}
