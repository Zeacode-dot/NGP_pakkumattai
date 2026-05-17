'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { isLoggedIn, getCustomers, addCustomer, updateCustomer, deleteCustomer, getBills } from '@/lib/storage';
import type { Customer } from '@/lib/storage';
import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';
import ChatBot from '@/components/ChatBot';

const emptyCustomer = (): Omit<Customer, 'id' | 'createdAt'> => ({ name: '', phone: '', email: '', address: '', city: '', gst: '' });

export default function CustomersPage() {
  const router = useRouter();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyCustomer());
  const [toast, setToast] = useState('');

  const load = () => setCustomers(getCustomers());

  useEffect(() => { if (!isLoggedIn()) { router.replace('/'); return; } load(); }, [router]);

  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(''), 3000); };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (editId) { updateCustomer(editId, form); showToast('✅ Customer updated'); }
    else { addCustomer(form); showToast('✅ Customer added'); }
    load(); setShowForm(false); setEditId(null); setForm(emptyCustomer());
  };

  const handleEdit = (c: Customer) => { setForm({ name: c.name, phone: c.phone, email: c.email, address: c.address, city: c.city, gst: c.gst }); setEditId(c.id); setShowForm(true); };
  const handleDelete = (id: string, name: string) => { if (!confirm(`Delete ${name}?`)) return; deleteCustomer(id); load(); showToast(`🗑️ ${name} deleted`); };

  const filtered = customers.filter(c => c.name.toLowerCase().includes(search.toLowerCase()) || c.phone.includes(search) || c.city.toLowerCase().includes(search.toLowerCase()));

  const getCustomerStats = (id: string) => {
    const bills = getBills().filter(b => b.customer.id === id);
    const revenue = bills.filter(b => b.status === 'paid').reduce((s, b) => s + b.total, 0);
    return { bills: bills.length, revenue };
  };

  return (
    <div className="admin-layout">
      <Sidebar />
      <main className="admin-main">
        <Header title="Customers" subtitle="Manage your customer directory" />
        <div className="admin-content">
          <div className="page-header">
            <div><div className="page-title">👥 Customer Directory</div><div className="page-subtitle">{customers.length} customers registered</div></div>
            <button className="btn btn-primary" onClick={() => { setForm(emptyCustomer()); setEditId(null); setShowForm(true); }}>➕ Add Customer</button>
          </div>

          {/* Modal Form */}
          {showForm && (
            <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)', zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <div className="card" style={{ width: 520, maxHeight: '90vh', overflowY: 'auto', animation: 'fadeInUp 0.3s ease' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                  <div className="section-title" style={{ marginBottom: 0 }}>{editId ? '✏️ Edit Customer' : '➕ New Customer'}</div>
                  <button style={{ background: 'none', border: 'none', fontSize: 20, color: 'var(--text-muted)', cursor: 'pointer' }} onClick={() => setShowForm(false)}>✕</button>
                </div>
                <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div className="form-group">
                    <label className="form-label">Name *</label>
                    <input className="form-input" placeholder="Customer / Company name" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required />
                  </div>
                  <div className="grid-2">
                    <div className="form-group">
                      <label className="form-label">Phone *</label>
                      <input className="form-input" placeholder="Mobile number" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} required />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Email</label>
                      <input className="form-input" placeholder="email@example.com" type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Address</label>
                    <input className="form-input" placeholder="Street / Area" value={form.address} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} />
                  </div>
                  <div className="grid-2">
                    <div className="form-group">
                      <label className="form-label">City</label>
                      <input className="form-input" placeholder="City" value={form.city} onChange={e => setForm(f => ({ ...f, city: e.target.value }))} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">GST Number</label>
                      <input className="form-input" placeholder="GSTIN (optional)" value={form.gst} onChange={e => setForm(f => ({ ...f, gst: e.target.value }))} />
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 6 }}>
                    <button type="button" className="btn btn-outline" onClick={() => setShowForm(false)}>Cancel</button>
                    <button type="submit" className="btn btn-primary">{editId ? '✅ Update' : '✅ Save Customer'}</button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Search */}
          <div className="card" style={{ marginBottom: 20 }}>
            <div className="search-wrap">
              <span className="search-icon">🔍</span>
              <input className="form-input" placeholder="Search by name, phone or city..." value={search} onChange={e => setSearch(e.target.value)} style={{ paddingLeft: 40, maxWidth: 360 }} />
            </div>
          </div>

          {/* Customer Grid */}
          {filtered.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">👥</div>
              <h3>No customers found</h3>
              <p>Add your first customer to get started</p>
              <button className="btn btn-primary" onClick={() => { setForm(emptyCustomer()); setEditId(null); setShowForm(true); }}>➕ Add Customer</button>
            </div>
          ) : (
            <div className="grid-3">
              {filtered.map(c => {
                const stats = getCustomerStats(c.id);
                return (
                  <div key={c.id} className="card" style={{ cursor: 'default' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <div style={{ width: 44, height: 44, borderRadius: '50%', background: 'linear-gradient(135deg, var(--primary), var(--accent))', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, fontWeight: 700, flexShrink: 0 }}>
                          {c.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div style={{ fontWeight: 700, fontSize: 15 }}>{c.name}</div>
                          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{c.city}</div>
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button className="btn btn-ghost btn-sm btn-icon" onClick={() => handleEdit(c)}>✏️</button>
                        <button className="btn btn-ghost btn-sm btn-icon" style={{ color: 'var(--danger)' }} onClick={() => handleDelete(c.id, c.name)}>🗑️</button>
                      </div>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, color: 'var(--text-muted)' }}>
                      <span>📞 {c.phone}</span>
                      {c.email && <span>✉️ {c.email}</span>}
                      {c.address && <span>📍 {c.address}</span>}
                      {c.gst && <span style={{ fontSize: 11 }}>GST: {c.gst}</span>}
                    </div>
                    <div className="divider" />
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                      <div><div style={{ color: 'var(--text-muted)' }}>Bills</div><div style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: 16 }}>{stats.bills}</div></div>
                      <div style={{ textAlign: 'right' }}><div style={{ color: 'var(--text-muted)' }}>Revenue</div><div style={{ fontWeight: 700, color: 'var(--success)', fontSize: 15 }}>₹{stats.revenue.toLocaleString('en-IN')}</div></div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>
      {toast && <div className="toast">{toast}</div>}
      <ChatBot />
    </div>
  );
}
