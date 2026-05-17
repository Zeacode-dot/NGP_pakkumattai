'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { isLoggedIn, getCustomers, getProducts, addBill, getSettings } from '@/lib/storage';
import type { Customer, Product, BillItem } from '@/lib/storage';
import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';
import ChatBot from '@/components/ChatBot';

const uid = () => crypto.randomUUID();
const today = () => new Date().toISOString().split('T')[0];
const dueDays = (n: number) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().split('T')[0]; };

export default function BillingPage() {
  const router = useRouter();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [settings, setSettings] = useState(getSettings());

  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [custSearch, setCustSearch] = useState('');
  const [date, setDate] = useState(today());
  const [dueDate, setDueDate] = useState(dueDays(15));
  const [status, setStatus] = useState<'paid' | 'pending' | 'overdue'>('pending');
  const [items, setItems] = useState<BillItem[]>([{ id: uid(), name: '', description: '', qty: 1, unit: 'Nos', rate: 0, amount: 0 }]);
  const [taxRate, setTaxRate] = useState(18);
  const [discountType, setDiscountType] = useState<'fixed' | 'percent'>('fixed');
  const [discountValue, setDiscountValue] = useState(0);
  const [notes, setNotes] = useState('Thank you for your business!');
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState('');

  useEffect(() => {
    if (!isLoggedIn()) { router.replace('/'); return; }
    setCustomers(getCustomers());
    setProducts(getProducts());
    const s = getSettings();
    setSettings(s);
    setTaxRate(s.taxRate);
  }, [router]);

  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(''), 3000); };

  const updateItem = (id: string, field: keyof BillItem, value: string | number) => {
    setItems(prev => prev.map(it => {
      if (it.id !== id) return it;
      const updated = { ...it, [field]: value };
      updated.amount = updated.qty * updated.rate;
      return updated;
    }));
  };

  const selectProduct = (itemId: string, productId: string) => {
    const p = products.find(x => x.id === productId);
    if (!p) return;
    setItems(prev => prev.map(it => {
      if (it.id !== itemId) return it;
      return { ...it, name: p.name, description: p.description, rate: p.price, unit: p.unit, amount: it.qty * p.price };
    }));
  };

  const addItem = () => setItems(prev => [...prev, { id: uid(), name: '', description: '', qty: 1, unit: 'Nos', rate: 0, amount: 0 }]);
  const removeItem = (id: string) => { if (items.length > 1) setItems(prev => prev.filter(it => it.id !== id)); };

  const subtotal = items.reduce((s, it) => s + it.amount, 0);
  const discountAmount = discountType === 'percent' ? (subtotal * discountValue) / 100 : discountValue;
  const taxable = subtotal - discountAmount;
  const taxAmount = (taxable * taxRate) / 100;
  const total = taxable + taxAmount;
  const sym = settings.currencySymbol;

  const filteredCustomers = customers.filter(c =>
    c.name.toLowerCase().includes(custSearch.toLowerCase()) ||
    c.phone.includes(custSearch)
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomer) { showToast('⚠️ Please select a customer'); return; }
    if (items.some(it => !it.name)) { showToast('⚠️ Fill all item names'); return; }
    setSaving(true);
    await new Promise(r => setTimeout(r, 600));
    const bill = addBill({ date, dueDate, customer: selectedCustomer, items, subtotal, taxRate, taxAmount, discountType, discountValue, discountAmount, total, status, notes });
    setSaving(false);
    router.push(`/bills/${bill.id}`);
  };

  return (
    <div className="admin-layout">
      <Sidebar />
      <main className="admin-main">
        <Header title="Create New Bill" subtitle="Fill in the details to generate an invoice" />
        <div className="admin-content">
          <form onSubmit={handleSubmit}>
            <div className="grid-2" style={{ marginBottom: 24 }}>

              {/* Customer */}
              <div className="card">
                <div className="section-title">👤 Select Customer</div>
                <div className="form-group" style={{ marginBottom: 12 }}>
                  <input className="form-input" placeholder="🔍 Search customer by name or phone..." value={custSearch} onChange={e => setCustSearch(e.target.value)} />
                </div>
                <div style={{ maxHeight: 200, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {filteredCustomers.map(c => (
                    <div key={c.id}
                      onClick={() => { setSelectedCustomer(c); setCustSearch(''); }}
                      style={{
                        padding: '10px 14px', borderRadius: 8, cursor: 'pointer',
                        background: selectedCustomer?.id === c.id ? 'rgba(99,102,241,0.15)' : 'var(--bg-hover)',
                        border: selectedCustomer?.id === c.id ? '1px solid var(--primary)' : '1px solid transparent',
                        transition: 'all 0.15s',
                      }}
                    >
                      <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--text-primary)' }}>{c.name}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{c.phone} • {c.city}</div>
                    </div>
                  ))}
                  {filteredCustomers.length === 0 && <div style={{ textAlign: 'center', padding: 20, color: 'var(--text-muted)', fontSize: 13 }}>No customers found. <button type="button" className="btn btn-ghost btn-sm" onClick={() => router.push('/customers')}>Add customer →</button></div>}
                </div>
                {selectedCustomer && (
                  <div style={{ marginTop: 12, background: 'rgba(99,102,241,0.08)', borderRadius: 8, padding: '12px 14px', border: '1px solid rgba(99,102,241,0.2)' }}>
                    <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--primary-light)', marginBottom: 4 }}>✅ Selected</div>
                    <div style={{ fontSize: 14, fontWeight: 700 }}>{selectedCustomer.name}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{selectedCustomer.address}, {selectedCustomer.city}</div>
                    {selectedCustomer.gst && <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>GST: {selectedCustomer.gst}</div>}
                  </div>
                )}
              </div>

              {/* Bill Details */}
              <div className="card">
                <div className="section-title">📋 Bill Details</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div className="grid-2">
                    <div className="form-group">
                      <label className="form-label">Bill Date</label>
                      <input className="form-input" type="date" value={date} onChange={e => setDate(e.target.value)} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Due Date</label>
                      <input className="form-input" type="date" value={dueDate} onChange={e => setDueDate(e.target.value)} />
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select className="form-select" value={status} onChange={e => setStatus(e.target.value as any)}>
                      <option value="pending">⏳ Pending</option>
                      <option value="paid">✅ Paid</option>
                      <option value="overdue">🚨 Overdue</option>
                    </select>
                  </div>
                  <div className="grid-2">
                    <div className="form-group">
                      <label className="form-label">GST Rate (%)</label>
                      <input className="form-input" type="number" value={taxRate} onChange={e => setTaxRate(+e.target.value)} min={0} max={28} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Discount Type</label>
                      <select className="form-select" value={discountType} onChange={e => setDiscountType(e.target.value as any)}>
                        <option value="fixed">Fixed ({sym})</option>
                        <option value="percent">Percent (%)</option>
                      </select>
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Discount Value</label>
                    <input className="form-input" type="number" value={discountValue} onChange={e => setDiscountValue(+e.target.value)} min={0} />
                  </div>
                </div>
              </div>
            </div>

            {/* Items Table */}
            <div className="card" style={{ marginBottom: 24 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                <div className="section-title" style={{ marginBottom: 0 }}>📦 Bill Items</div>
                <button type="button" className="btn btn-outline btn-sm" onClick={addItem}>+ Add Item</button>
              </div>

              <div style={{ overflowX: 'auto' }}>
                <table className="invoice-items-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr style={{ background: 'var(--bg-hover)' }}>
                      <th style={{ padding: '10px 12px', textAlign: 'left', fontSize: 11, color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase' }}>Product</th>
                      <th style={{ padding: '10px 12px', textAlign: 'left', fontSize: 11, color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase' }}>Description</th>
                      <th style={{ padding: '10px 12px', textAlign: 'center', fontSize: 11, color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', width: 80 }}>Unit</th>
                      <th style={{ padding: '10px 12px', textAlign: 'center', fontSize: 11, color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', width: 70 }}>Qty</th>
                      <th style={{ padding: '10px 12px', textAlign: 'right', fontSize: 11, color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', width: 110 }}>Rate ({sym})</th>
                      <th style={{ padding: '10px 12px', textAlign: 'right', fontSize: 11, color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', width: 120 }}>Amount ({sym})</th>
                      <th style={{ width: 40 }}></th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item, idx) => (
                      <tr key={item.id} style={{ borderTop: '1px solid var(--border-light)' }}>
                        <td style={{ padding: '8px 12px' }}>
                          <select className="form-select" style={{ marginBottom: 4, fontSize: 12 }} onChange={e => selectProduct(item.id, e.target.value)} defaultValue="">
                            <option value="">Pick from catalog…</option>
                            {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                          </select>
                          <input className="form-input" style={{ fontSize: 13 }} placeholder="Item name *" value={item.name} onChange={e => updateItem(item.id, 'name', e.target.value)} required />
                        </td>
                        <td style={{ padding: '8px 12px' }}>
                          <input className="form-input" style={{ fontSize: 13 }} placeholder="Description" value={item.description} onChange={e => updateItem(item.id, 'description', e.target.value)} />
                        </td>
                        <td style={{ padding: '8px 12px' }}>
                          <input className="form-input" style={{ textAlign: 'center', fontSize: 13 }} value={item.unit} onChange={e => updateItem(item.id, 'unit', e.target.value)} />
                        </td>
                        <td style={{ padding: '8px 12px' }}>
                          <input className="form-input" style={{ textAlign: 'center', fontSize: 13 }} type="number" min={1} value={item.qty} onChange={e => updateItem(item.id, 'qty', +e.target.value)} />
                        </td>
                        <td style={{ padding: '8px 12px' }}>
                          <input className="form-input" style={{ textAlign: 'right', fontSize: 13 }} type="number" min={0} value={item.rate} onChange={e => updateItem(item.id, 'rate', +e.target.value)} />
                        </td>
                        <td style={{ padding: '8px 12px', textAlign: 'right', fontWeight: 600, color: 'var(--primary-light)', fontSize: 14 }}>
                          {sym}{item.amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </td>
                        <td style={{ padding: '8px 4px' }}>
                          <button type="button" onClick={() => removeItem(item.id)} style={{ background: 'none', border: 'none', color: 'var(--danger)', cursor: 'pointer', fontSize: 18, opacity: items.length === 1 ? 0.3 : 1 }} disabled={items.length === 1}>✕</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Totals */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 20 }}>
                <div className="invoice-totals">
                  <div className="invoice-total-row"><span>Subtotal</span><span>{sym}{subtotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span></div>
                  {discountAmount > 0 && <div className="invoice-total-row" style={{ color: 'var(--success)' }}><span>Discount</span><span>- {sym}{discountAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span></div>}
                  <div className="invoice-total-row"><span>GST ({taxRate}%)</span><span>{sym}{taxAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span></div>
                  <div className="invoice-total-row grand"><span>TOTAL</span><span>{sym}{total.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span></div>
                </div>
              </div>
            </div>

            {/* Notes + Submit */}
            <div className="card">
              <div className="form-group" style={{ marginBottom: 20 }}>
                <label className="form-label">📝 Notes / Terms</label>
                <textarea className="form-textarea" value={notes} onChange={e => setNotes(e.target.value)} placeholder="Payment terms, bank details, notes..." />
              </div>
              <div style={{ display: 'flex', gap: 14, justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-outline" onClick={() => router.push('/bills')}>Cancel</button>
                <button type="submit" className="btn btn-primary btn-lg" disabled={saving}>
                  {saving ? <><span className="spin" style={{ display: 'inline-block' }}>⟳</span> Creating...</> : '✅ Create Bill'}
                </button>
              </div>
            </div>
          </form>
        </div>
      </main>
      {toast && <div className="toast">{toast}</div>}
      <ChatBot />
    </div>
  );
}
