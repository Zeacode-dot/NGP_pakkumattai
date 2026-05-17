'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { isLoggedIn, getSettings, saveSettings, DEFAULT_SETTINGS } from '@/lib/storage';
import type { Settings } from '@/lib/storage';
import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';
import ChatBot from '@/components/ChatBot';

export default function SettingsPage() {
  const router = useRouter();
  const [form, setForm] = useState<Settings>(DEFAULT_SETTINGS);
  const [toast, setToast] = useState('');
  const [activeTab, setActiveTab] = useState<'company' | 'billing' | 'account'>('company');

  useEffect(() => { if (!isLoggedIn()) { router.replace('/'); return; } setForm(getSettings()); }, [router]);

  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(''), 3000); };

  const handleSave = (e: React.FormEvent) => { e.preventDefault(); saveSettings(form); showToast('✅ Settings saved successfully!'); };
  const handleReset = () => { if (!confirm('Reset to defaults?')) return; saveSettings(DEFAULT_SETTINGS); setForm(DEFAULT_SETTINGS); showToast('🔄 Reset to defaults'); };

  const set = (key: keyof Settings, value: string | number) => setForm(f => ({ ...f, [key]: value }));

  const TABS = [
    { key: 'company', label: '🏪 Company Info' },
    { key: 'billing', label: '🧾 Billing Config' },
    { key: 'account', label: '👤 Account' },
  ] as const;

  return (
    <div className="admin-layout">
      <Sidebar />
      <main className="admin-main">
        <Header title="Settings" subtitle="Configure your billing system" />
        <div className="admin-content">
          <div style={{ maxWidth: 760 }}>
            {/* Tabs */}
            <div style={{ display: 'flex', gap: 4, marginBottom: 24, background: 'var(--bg-card)', padding: 6, borderRadius: 12, border: '1px solid var(--border-light)', width: 'fit-content' }}>
              {TABS.map(tab => (
                <button key={tab.key} className={`btn btn-sm ${activeTab === tab.key ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setActiveTab(tab.key)}>
                  {tab.label}
                </button>
              ))}
            </div>

            <form onSubmit={handleSave}>
              {activeTab === 'company' && (
                <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <div className="section-title">🏪 Company Information</div>
                  <div className="form-group">
                    <label className="form-label">Company Name *</label>
                    <input className="form-input" value={form.companyName} onChange={e => set('companyName', e.target.value)} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Tagline</label>
                    <input className="form-input" placeholder="Your company tagline" value={form.tagline} onChange={e => set('tagline', e.target.value)} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Address *</label>
                    <textarea className="form-textarea" style={{ minHeight: 70 }} value={form.address} onChange={e => set('address', e.target.value)} required />
                  </div>
                  <div className="grid-2">
                    <div className="form-group">
                      <label className="form-label">Phone</label>
                      <input className="form-input" placeholder="+91 XXXXX XXXXX" value={form.phone} onChange={e => set('phone', e.target.value)} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Email</label>
                      <input className="form-input" type="email" value={form.email} onChange={e => set('email', e.target.value)} />
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">GST Number</label>
                    <input className="form-input" placeholder="15-digit GSTIN" value={form.gst} onChange={e => set('gst', e.target.value)} />
                  </div>
                </div>
              )}

              {activeTab === 'billing' && (
                <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <div className="section-title">🧾 Billing Configuration</div>
                  <div className="grid-2">
                    <div className="form-group">
                      <label className="form-label">Currency</label>
                      <select className="form-select" value={form.currency} onChange={e => set('currency', e.target.value)}>
                        <option value="INR">INR — Indian Rupee</option>
                        <option value="USD">USD — US Dollar</option>
                        <option value="EUR">EUR — Euro</option>
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Currency Symbol</label>
                      <input className="form-input" value={form.currencySymbol} onChange={e => set('currencySymbol', e.target.value)} maxLength={3} />
                    </div>
                  </div>
                  <div className="grid-2">
                    <div className="form-group">
                      <label className="form-label">Default Tax Rate (%)</label>
                      <input className="form-input" type="number" min={0} max={100} value={form.taxRate} onChange={e => set('taxRate', +e.target.value)} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Bill Number Prefix</label>
                      <input className="form-input" placeholder="NGP" value={form.billPrefix} onChange={e => set('billPrefix', e.target.value)} maxLength={6} />
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Next Bill Number</label>
                    <input className="form-input" type="number" min={1} value={form.nextBillNumber} onChange={e => set('nextBillNumber', +e.target.value)} />
                    <span style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>Next bill will be: <b style={{ color: 'var(--primary-light)' }}>{form.billPrefix}-{form.nextBillNumber}</b></span>
                  </div>
                  <div style={{ background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.2)', borderRadius: 10, padding: '12px 16px', fontSize: 13, color: 'var(--warning)' }}>
                    ⚠️ Changing the next bill number will affect future invoice numbering. Make sure the number doesn't overlap with existing bills.
                  </div>
                </div>
              )}

              {activeTab === 'account' && (
                <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <div className="section-title">👤 Admin Account</div>
                  <div style={{ background: 'var(--bg-hover)', borderRadius: 12, padding: '20px 24px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 16 }}>
                      <div style={{ width: 56, height: 56, borderRadius: '50%', background: 'linear-gradient(135deg, var(--primary), var(--accent))', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, fontWeight: 700 }}>P</div>
                      <div>
                        <div style={{ fontSize: 18, fontWeight: 700 }}>Prakash</div>
                        <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>Administrator</div>
                      </div>
                      <span className="badge badge-success" style={{ marginLeft: 'auto' }}>● Active</span>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, fontSize: 13 }}>
                      {[['Username', 'Prakash'], ['Role', 'Admin'], ['Access', 'Full Access'], ['Login', 'Local Auth']].map(([k, v]) => (
                        <div key={k} style={{ background: 'var(--bg-card)', borderRadius: 8, padding: '10px 14px' }}>
                          <div style={{ color: 'var(--text-muted)', marginBottom: 3 }}>{k}</div>
                          <div style={{ fontWeight: 600 }}>{v}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div style={{ background: 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.2)', borderRadius: 10, padding: '12px 16px', fontSize: 13, color: 'var(--primary-light)' }}>
                    ℹ️ Admin credentials are: <b>Username: Prakash</b> | <b>Password: Prakash@123</b>
                  </div>
                </div>
              )}

              <div style={{ display: 'flex', gap: 12, marginTop: 20 }}>
                {activeTab !== 'account' && (
                  <button type="submit" className="btn btn-primary">✅ Save Settings</button>
                )}
                <button type="button" className="btn btn-outline" onClick={handleReset}>🔄 Reset Defaults</button>
              </div>
            </form>
          </div>
        </div>
      </main>
      {toast && <div className="toast">{toast}</div>}
      <ChatBot />
    </div>
  );
}
