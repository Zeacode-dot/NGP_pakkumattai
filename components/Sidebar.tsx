'use client';
import { useRouter, usePathname } from 'next/navigation';
import { logout } from '@/lib/storage';

const NAV_ITEMS = [
  { href: '/dashboard', icon: '📊', label: 'Dashboard' },
  { href: '/billing', icon: '➕', label: 'New Bill', badge: '' },
  { href: '/bills', icon: '🧾', label: 'All Bills' },
  { href: '/customers', icon: '👥', label: 'Customers' },
  { href: '/products', icon: '📦', label: 'Products' },
  { href: '/settings', icon: '⚙️', label: 'Settings' },
];

export default function Sidebar() {
  const router = useRouter();
  const pathname = usePathname();

  const handleLogout = () => {
    logout();
    router.push('/');
  };

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <div className="sidebar-logo-icon">🏪</div>
        <div className="sidebar-logo-text">
          <h2>NGP Pakkumattai</h2>
          <p>Billing Admin Panel</p>
        </div>
      </div>

      <nav className="sidebar-nav">
        <span className="sidebar-section-label">Main Menu</span>
        {NAV_ITEMS.map(item => (
          <button
            key={item.href}
            className={`nav-link${pathname.startsWith(item.href) ? ' active' : ''}`}
            onClick={() => router.push(item.href)}
          >
            <span className="nav-icon">{item.icon}</span>
            <span>{item.label}</span>
            {item.badge && <span className="nav-badge">{item.badge}</span>}
          </button>
        ))}
      </nav>

      <div className="sidebar-footer">
        <button
          className="nav-link"
          onClick={handleLogout}
          style={{ width: '100%', color: 'var(--danger)' }}
        >
          <span className="nav-icon">🚪</span>
          <span>Logout</span>
        </button>
        <div style={{ marginTop: 12, fontSize: 11, color: 'var(--text-muted)', textAlign: 'center' }}>
          Logged in as <b style={{ color: 'var(--primary-light)' }}>Prakash</b>
        </div>
      </div>
    </aside>
  );
}
