'use client';
import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { isLoggedIn, getBillById, getSettings } from '@/lib/storage';
import type { Bill } from '@/lib/storage';
import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';
import ChatBot from '@/components/ChatBot';
import { downloadBillPDF } from '@/lib/pdf';
import { downloadBillXLS } from '@/lib/excel';

export default function BillDetailPage() {
  const router = useRouter();
  const params = useParams();
  const [bill, setBill] = useState<Bill | null>(null);
  const [sym, setSym] = useState('₹');
  const [settings, setSettings] = useState<ReturnType<typeof getSettings> | null>(null);
  const [toast, setToast] = useState('');

  useEffect(() => {
    if (!isLoggedIn()) { router.replace('/'); return; }
    const id = typeof params.id === 'string' ? params.id : params.id?.[0];
    if (id) {
      const b = getBillById(id);
      if (!b) { router.replace('/bills'); return; }
      setBill(b);
    }
    const s = getSettings();
    setSettings(s);
    setSym(s.currencySymbol);
  }, [router, params.id]);

  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(''), 3000); };

  if (!bill || !settings) return <div className="loading-overlay"><span className="spin" style={{ fontSize: 40 }}>⟳</span></div>;

  const statusMap: Record<string, [string, string]> = {
    paid: ['badge-success', '✅ Paid'],
    pending: ['badge-warning', '⏳ Pending'],
    overdue: ['badge-danger', '🚨 Overdue'],
  };
  const [badgeClass, badgeLabel] = statusMap[bill.status] || ['badge-gray', bill.status];

  return (
    <div className="admin-layout">
      <Sidebar />
      <main className="admin-main">
        <Header title={`Bill ${bill.billNumber}`} subtitle={`${bill.customer.name} • ${bill.date}`} />
        <div className="admin-content">

          {/* Action Bar */}
          <div style={{ display: 'flex', gap: 12, marginBottom: 24, flexWrap: 'wrap' }}>
            <button className="btn btn-outline btn-sm" onClick={() => router.push('/bills')}>← Back</button>
            <button className="btn btn-danger btn-sm" onClick={() => { downloadBillPDF(bill); showToast('📄 PDF downloading...'); }}>
              📄 Download PDF
            </button>
            <button className="btn btn-success btn-sm" onClick={() => { downloadBillXLS(bill); showToast('📊 Excel downloading...'); }}>
              📊 Download XLS
            </button>
            <button className="btn btn-outline btn-sm" onClick={() => window.print()}>🖨️ Print</button>
          </div>

          {/* Invoice Card */}
          <div className="card" style={{ maxWidth: 860, margin: '0 auto' }} id="invoice-print">
            {/* Header */}
            <div style={{ background: 'linear-gradient(135deg, #4f46e5, #6366f1)', borderRadius: 10, padding: '24px 28px', marginBottom: 28, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16 }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
                  <div style={{ width: 44, height: 44, background: 'rgba(255,255,255,0.2)', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22 }}>🏪</div>
                  <div>
                    <div style={{ fontSize: 20, fontWeight: 800, color: '#fff' }}>{settings.companyName}</div>
                    <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.7)' }}>{settings.tagline}</div>
                  </div>
                </div>
                <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.8)', lineHeight: 1.6 }}>
                  <div>{settings.address}</div>
                  <div>📞 {settings.phone} | ✉️ {settings.email}</div>
                  {settings.gst && <div>GST: {settings.gst}</div>}
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ background: 'rgba(255,255,255,0.15)', borderRadius: 10, padding: '14px 20px', backdropFilter: 'blur(8px)' }}>
                  <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.6)', letterSpacing: 2, marginBottom: 4 }}>INVOICE</div>
                  <div style={{ fontSize: 22, fontWeight: 800, color: '#fff' }}>{bill.billNumber}</div>
                  <div style={{ marginTop: 8 }}><span className={`badge ${badgeClass}`}>{badgeLabel}</span></div>
                </div>
              </div>
            </div>

            {/* Bill To + Dates */}
            <div className="grid-2" style={{ marginBottom: 24 }}>
              <div style={{ background: 'var(--bg-hover)', borderRadius: 10, padding: '16px 20px' }}>
                <div style={{ fontSize: 11, color: 'var(--primary-light)', fontWeight: 700, letterSpacing: 1, marginBottom: 10 }}>BILL TO</div>
                <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>{bill.customer.name}</div>
                <div style={{ fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.6 }}>
                  <div>{bill.customer.address}</div>
                  <div>{bill.customer.city}</div>
                  <div>📞 {bill.customer.phone}</div>
                  {bill.customer.email && <div>✉️ {bill.customer.email}</div>}
                  {bill.customer.gst && <div>GST: {bill.customer.gst}</div>}
                </div>
              </div>
              <div style={{ background: 'var(--bg-hover)', borderRadius: 10, padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ fontSize: 11, color: 'var(--primary-light)', fontWeight: 700, letterSpacing: 1, marginBottom: 2 }}>DETAILS</div>
                {[['Invoice No', bill.billNumber], ['Invoice Date', bill.date], ['Due Date', bill.dueDate], ['Status', bill.status.toUpperCase()]].map(([k, v]) => (
                  <div key={k} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                    <span style={{ color: 'var(--text-muted)' }}>{k}</span>
                    <span style={{ fontWeight: 600 }}>{v}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Items */}
            <div className="table-wrap" style={{ marginBottom: 24 }}>
              <table>
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Item / Description</th>
                    <th style={{ textAlign: 'center' }}>Unit</th>
                    <th style={{ textAlign: 'center' }}>Qty</th>
                    <th style={{ textAlign: 'right' }}>Rate</th>
                    <th style={{ textAlign: 'right' }}>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {bill.items.map((item, i) => (
                    <tr key={item.id}>
                      <td style={{ color: 'var(--text-muted)' }}>{i + 1}</td>
                      <td>
                        <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{item.name}</div>
                        {item.description && <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{item.description}</div>}
                      </td>
                      <td style={{ textAlign: 'center' }}>{item.unit}</td>
                      <td style={{ textAlign: 'center' }}>{item.qty}</td>
                      <td style={{ textAlign: 'right' }}>{sym}{item.rate.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                      <td style={{ textAlign: 'right', fontWeight: 700, color: 'var(--primary-light)' }}>{sym}{item.amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Totals */}
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 24 }}>
              <div className="invoice-totals">
                <div className="invoice-total-row"><span>Subtotal</span><span>{sym}{bill.subtotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span></div>
                {bill.discountAmount > 0 && <div className="invoice-total-row" style={{ color: 'var(--success)' }}><span>Discount ({bill.discountType === 'percent' ? `${bill.discountValue}%` : 'flat'})</span><span>- {sym}{bill.discountAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span></div>}
                <div className="invoice-total-row"><span>GST ({bill.taxRate}%)</span><span>{sym}{bill.taxAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span></div>
                <div className="invoice-total-row grand"><span>TOTAL</span><span>{sym}{bill.total.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span></div>
              </div>
            </div>

            {/* Notes */}
            {bill.notes && (
              <div style={{ background: 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.2)', borderRadius: 10, padding: '14px 18px', marginBottom: 20 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--primary-light)', marginBottom: 4 }}>NOTES</div>
                <div style={{ fontSize: 14, color: 'var(--text-secondary)' }}>{bill.notes}</div>
              </div>
            )}

            {/* Footer */}
            <div style={{ textAlign: 'center', borderTop: '1px solid var(--border-light)', paddingTop: 16 }}>
              <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>Thank you for your business!</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>{settings.companyName} | {settings.phone} | {settings.email}</div>
            </div>
          </div>
        </div>
      </main>
      {toast && <div className="toast">{toast}</div>}
      <ChatBot />
    </div>
  );
}
