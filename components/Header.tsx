'use client';
import { useRouter } from 'next/navigation';
import { getSettings, logout } from '@/lib/storage';
import { useState, useEffect } from 'react';

interface HeaderProps { title: string; subtitle?: string; }

export default function Header({ title, subtitle }: HeaderProps) {
  const router = useRouter();
  const [companyName, setCompanyName] = useState('NGP Pakkumattai');
  const [time, setTime] = useState('');

  useEffect(() => {
    setCompanyName(getSettings().companyName);
    const tick = () => setTime(new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <header className="admin-header">
      <div>
        <div className="header-title">{title}</div>
        {subtitle && <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>{subtitle}</div>}
      </div>
      <div className="header-right">
        <div style={{ fontSize: 13, color: 'var(--text-muted)', background: 'var(--bg-input)', padding: '6px 14px', borderRadius: 8, border: '1px solid var(--border-light)' }}>
          🕐 {time}
        </div>
        <div
          title={companyName}
          className="header-avatar"
          onClick={() => router.push('/settings')}
        >
          P
        </div>
      </div>
    </header>
  );
}
