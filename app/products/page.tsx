'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { isLoggedIn, getProducts, addProduct, updateProduct, deleteProduct } from '@/lib/storage';
import type { Product } from '@/lib/storage';
import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';
import ChatBot from '@/components/ChatBot';

const CATEGORIES = ['Building Material', 'Aggregate', 'Hardware', 'Electrical', 'Plumbing', 'Services', 'Other'];
const UNITS = ['Nos', 'Kg', 'Ton', 'Bag', 'Box', 'Lorry', 'Feet', 'Meter', 'Sqft', 'Litre', 'Set'];
const emptyProduct = (): Omit<Product, 'id' | 'createdAt'> => ({ name: '', description: '', category: 'Building Material', price: 0, unit: 'Nos' });

const CATEGORY_ICONS: Record<string, string> = { 'Building Material': '🏗️', 'Aggregate': '⛏️', 'Hardware': '🔧', 'Electrical': '⚡', 'Plumbing': '🚿', 'Services': '🛠️', 'Other': '📦' };

export default function ProductsPage() {
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState('');
  const [filterCat, setFilterCat] = useState('all');
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyProduct());
  const [toast, setToast] = useState('');

  const load = () => setProducts(getProducts());
  useEffect(() => { if (!isLoggedIn()) { router.replace('/'); return; } load(); }, [router]);

  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(''), 3000); };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (editId) { updateProduct(editId, form); showToast('✅ Product updated'); }
    else { addProduct(form); showToast('✅ Product added'); }
    load(); setShowForm(false); setEditId(null); setForm(emptyProduct());
  };

  const handleEdit = (p: Product) => { setForm({ name: p.name, description: p.description, category: p.category, price: p.price, unit: p.unit }); setEditId(p.id); setShowForm(true); };
  const handleDelete = (id: string, name: string) => { if (!confirm(`Delete "${name}"?`)) return; deleteProduct(id); load(); showToast(`🗑️ ${name} deleted`); };

  const filtered = products
    .filter(p => (filterCat === 'all' || p.category === filterCat) && (p.name.toLowerCase().includes(search.toLowerCase()) || p.category.toLowerCase().includes(search.toLowerCase())));

  const categories = Array.from(new Set(products.map(p => p.category)));

  return (
    <div className="admin-layout">
      <Sidebar />
      <main className="admin-main">
        <Header title="Products & Services" subtitle="Manage your price catalog" />
        <div className="admin-content">
          <div className="page-header">
            <div><div className="page-title">📦 Product Catalog</div><div className="page-subtitle">{products.length} items in catalog</div></div>
            <button className="btn btn-primary" onClick={() => { setForm(emptyProduct()); setEditId(null); setShowForm(true); }}>➕ Add Product</button>
          </div>

          {/* Modal */}
          {showForm && (
            <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)', zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <div className="card" style={{ width: 480, animation: 'fadeInUp 0.3s ease' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                  <div className="section-title" style={{ marginBottom: 0 }}>{editId ? '✏️ Edit Product' : '➕ New Product'}</div>
                  <button style={{ background: 'none', border: 'none', fontSize: 20, color: 'var(--text-muted)', cursor: 'pointer' }} onClick={() => setShowForm(false)}>✕</button>
                </div>
                <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div className="form-group">
                    <label className="form-label">Product / Service Name *</label>
                    <input className="form-input" placeholder="e.g. Cement Bag 50kg" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Description</label>
                    <input className="form-input" placeholder="Short description" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
                  </div>
                  <div className="grid-2">
                    <div className="form-group">
                      <label className="form-label">Category</label>
                      <select className="form-select" value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}>
                        {CATEGORIES.map(c => <option key={c}>{c}</option>)}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Unit</label>
                      <select className="form-select" value={form.unit} onChange={e => setForm(f => ({ ...f, unit: e.target.value }))}>
                        {UNITS.map(u => <option key={u}>{u}</option>)}
                      </select>
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Price (₹) *</label>
                    <input className="form-input" type="number" min={0} placeholder="0.00" value={form.price} onChange={e => setForm(f => ({ ...f, price: +e.target.value }))} required />
                  </div>
                  <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 6 }}>
                    <button type="button" className="btn btn-outline" onClick={() => setShowForm(false)}>Cancel</button>
                    <button type="submit" className="btn btn-primary">{editId ? '✅ Update' : '✅ Save Product'}</button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Filter bar */}
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 20, alignItems: 'center' }}>
            <div className="search-wrap" style={{ flex: 1, minWidth: 200 }}>
              <span className="search-icon">🔍</span>
              <input className="form-input" placeholder="Search products..." value={search} onChange={e => setSearch(e.target.value)} style={{ paddingLeft: 40, width: '100%' }} />
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button className={`btn btn-sm ${filterCat === 'all' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setFilterCat('all')}>All ({products.length})</button>
              {categories.map(cat => (
                <button key={cat} className={`btn btn-sm ${filterCat === cat ? 'btn-primary' : 'btn-outline'}`} onClick={() => setFilterCat(cat)}>
                  {CATEGORY_ICONS[cat] || '📦'} {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Products Grid */}
          {filtered.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">📦</div>
              <h3>No products found</h3>
              <p>Add products to your catalog</p>
              <button className="btn btn-primary" onClick={() => { setForm(emptyProduct()); setEditId(null); setShowForm(true); }}>➕ Add Product</button>
            </div>
          ) : (
            <div className="grid-3">
              {filtered.map(p => (
                <div key={p.id} className="card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(99,102,241,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20 }}>
                        {CATEGORY_ICONS[p.category] || '📦'}
                      </div>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: 14 }}>{p.name}</div>
                        <span className="badge badge-info" style={{ fontSize: 10 }}>{p.category}</span>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button className="btn btn-ghost btn-sm btn-icon" onClick={() => handleEdit(p)}>✏️</button>
                      <button className="btn btn-ghost btn-sm btn-icon" style={{ color: 'var(--danger)' }} onClick={() => handleDelete(p.id, p.name)}>🗑️</button>
                    </div>
                  </div>
                  {p.description && <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 12 }}>{p.description}</div>}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ fontSize: 22, fontWeight: 800, color: 'var(--primary-light)' }}>₹{p.price.toLocaleString('en-IN')}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', background: 'var(--bg-hover)', padding: '4px 10px', borderRadius: 6 }}>per {p.unit}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
      {toast && <div className="toast">{toast}</div>}
      <ChatBot />
    </div>
  );
}
