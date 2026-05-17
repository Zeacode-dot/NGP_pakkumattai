// ============================================================
// Storage Layer — LocalStorage CRUD for all entities
// ============================================================

export interface BillItem {
  id: string;
  name: string;
  description: string;
  qty: number;
  unit: string;
  rate: number;
  amount: number;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  email: string;
  address: string;
  gst: string;
  city: string;
  createdAt: string;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  category: string;
  price: number;
  unit: string;
  createdAt: string;
}

export interface Bill {
  id: string;
  billNumber: string;
  date: string;
  dueDate: string;
  customer: Customer;
  items: BillItem[];
  subtotal: number;
  taxRate: number;
  taxAmount: number;
  discountType: 'fixed' | 'percent';
  discountValue: number;
  discountAmount: number;
  total: number;
  status: 'paid' | 'pending' | 'overdue';
  notes: string;
  createdAt: string;
}

export interface Settings {
  companyName: string;
  tagline: string;
  address: string;
  phone: string;
  email: string;
  gst: string;
  currency: string;
  currencySymbol: string;
  taxRate: number;
  billPrefix: string;
  nextBillNumber: number;
}

const KEYS = {
  bills: 'ngp_bills',
  customers: 'ngp_customers',
  products: 'ngp_products',
  settings: 'ngp_settings',
  auth: 'ngp_auth',
};

const safeGet = <T>(key: string, fallback: T): T => {
  if (typeof window === 'undefined') return fallback;
  try {
    const d = localStorage.getItem(key);
    return d ? JSON.parse(d) : fallback;
  } catch { return fallback; }
};
const safeSet = (key: string, value: unknown) => {
  if (typeof window === 'undefined') return;
  localStorage.setItem(key, JSON.stringify(value));
};

// ── Auth ──────────────────────────────────────────────────
export const AUTH = { username: 'Prakash', password: 'Prakash@123' };
export const isLoggedIn = () => safeGet<boolean>(KEYS.auth, false);
export const login = (u: string, p: string): boolean => {
  if (u === AUTH.username && p === AUTH.password) { safeSet(KEYS.auth, true); return true; }
  return false;
};
export const logout = () => safeSet(KEYS.auth, false);

// ── Settings ──────────────────────────────────────────────
export const DEFAULT_SETTINGS: Settings = {
  companyName: 'NGP Pakkumattai',
  tagline: 'Quality Products & Services',
  address: 'Pakkumattai, Namakkal, Tamil Nadu - 637018',
  phone: '+91 98765 43210',
  email: 'ngppakkumattai@gmail.com',
  gst: '33AAAAA0000A1Z5',
  currency: 'INR',
  currencySymbol: '₹',
  taxRate: 18,
  billPrefix: 'NGP',
  nextBillNumber: 1001,
};
export const getSettings = (): Settings => safeGet<Settings>(KEYS.settings, DEFAULT_SETTINGS);
export const saveSettings = (s: Settings) => safeSet(KEYS.settings, s);

// ── Customers ─────────────────────────────────────────────
export const getCustomers = (): Customer[] => safeGet<Customer[]>(KEYS.customers, SEED_CUSTOMERS);
export const saveCustomers = (list: Customer[]) => safeSet(KEYS.customers, list);
export const addCustomer = (c: Omit<Customer, 'id' | 'createdAt'>): Customer => {
  const cust: Customer = { ...c, id: crypto.randomUUID(), createdAt: new Date().toISOString() };
  const list = getCustomers(); list.push(cust); saveCustomers(list); return cust;
};
export const updateCustomer = (id: string, data: Partial<Customer>) => {
  const list = getCustomers().map(c => c.id === id ? { ...c, ...data } : c);
  saveCustomers(list);
};
export const deleteCustomer = (id: string) => saveCustomers(getCustomers().filter(c => c.id !== id));
export const getCustomerById = (id: string) => getCustomers().find(c => c.id === id);

// ── Products ──────────────────────────────────────────────
export const getProducts = (): Product[] => safeGet<Product[]>(KEYS.products, SEED_PRODUCTS);
export const saveProducts = (list: Product[]) => safeSet(KEYS.products, list);
export const addProduct = (p: Omit<Product, 'id' | 'createdAt'>): Product => {
  const prod: Product = { ...p, id: crypto.randomUUID(), createdAt: new Date().toISOString() };
  const list = getProducts(); list.push(prod); saveProducts(list); return prod;
};
export const updateProduct = (id: string, data: Partial<Product>) => {
  const list = getProducts().map(p => p.id === id ? { ...p, ...data } : p);
  saveProducts(list);
};
export const deleteProduct = (id: string) => saveProducts(getProducts().filter(p => p.id !== id));

// ── Bills ─────────────────────────────────────────────────
export const getBills = (): Bill[] => safeGet<Bill[]>(KEYS.bills, SEED_BILLS);
export const saveBills = (list: Bill[]) => safeSet(KEYS.bills, list);
export const getBillById = (id: string) => getBills().find(b => b.id === id);
export const addBill = (b: Omit<Bill, 'id' | 'createdAt' | 'billNumber'>): Bill => {
  const settings = getSettings();
  const bill: Bill = {
    ...b,
    id: crypto.randomUUID(),
    billNumber: `${settings.billPrefix}-${settings.nextBillNumber}`,
    createdAt: new Date().toISOString(),
  };
  saveBills([...getBills(), bill]);
  saveSettings({ ...settings, nextBillNumber: settings.nextBillNumber + 1 });
  return bill;
};
export const updateBill = (id: string, data: Partial<Bill>) => {
  saveBills(getBills().map(b => b.id === id ? { ...b, ...data } : b));
};
export const deleteBill = (id: string) => saveBills(getBills().filter(b => b.id !== id));

// ── Dashboard Stats ───────────────────────────────────────
export const getDashboardStats = () => {
  const bills = getBills();
  const sym = getSettings().currencySymbol;
  const totalRevenue = bills.filter(b => b.status === 'paid').reduce((s, b) => s + b.total, 0);
  const pending = bills.filter(b => b.status === 'pending').reduce((s, b) => s + b.total, 0);
  const overdue = bills.filter(b => b.status === 'overdue').length;
  const thisMonth = bills.filter(b => {
    const d = new Date(b.createdAt); const n = new Date();
    return d.getMonth() === n.getMonth() && d.getFullYear() === n.getFullYear();
  });
  const monthRevenue = thisMonth.filter(b => b.status === 'paid').reduce((s, b) => s + b.total, 0);

  // Today stats
  const todayStr = new Date().toISOString().split('T')[0];
  const todayBills = bills.filter(b => b.date === todayStr || b.createdAt.startsWith(todayStr));
  const todayCount = todayBills.length;
  const todayTotal = todayBills.reduce((s, b) => s + b.total, 0);
  const todayPaid = todayBills.filter(b => b.status === 'paid').reduce((s, b) => s + b.total, 0);

  // Monthly chart data (last 6 months)
  const months: Record<string, number> = {};
  for (let i = 5; i >= 0; i--) {
    const d = new Date(); d.setMonth(d.getMonth() - i);
    const key = d.toLocaleString('en', { month: 'short', year: '2-digit' });
    months[key] = 0;
  }
  bills.filter(b => b.status === 'paid').forEach(b => {
    const d = new Date(b.createdAt);
    const key = d.toLocaleString('en', { month: 'short', year: '2-digit' });
    if (key in months) months[key] += b.total;
  });
  const chartData = Object.entries(months).map(([month, revenue]) => ({ month, revenue }));

  // Last 7 days — per-day bill count + total amount
  const dailyMap: Record<string, { count: number; total: number; paid: number }> = {};
  for (let i = 6; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    const key = d.toISOString().split('T')[0];
    dailyMap[key] = { count: 0, total: 0, paid: 0 };
  }
  bills.forEach(b => {
    const key = b.date || b.createdAt.split('T')[0];
    if (key in dailyMap) {
      dailyMap[key].count += 1;
      dailyMap[key].total += b.total;
      if (b.status === 'paid') dailyMap[key].paid += b.total;
    }
  });
  const dailyData = Object.entries(dailyMap).map(([date, v]) => ({
    date,
    label: new Date(date).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }),
    count: v.count,
    total: v.total,
    paid: v.paid,
  }));

  // Pie chart — status distribution
  const paidCount = bills.filter(b => b.status === 'paid').length;
  const pendingCount = bills.filter(b => b.status === 'pending').length;
  const overdueCount = bills.filter(b => b.status === 'overdue').length;
  const statusPieData = [
    { name: 'Paid', value: paidCount, amount: totalRevenue, color: '#10b981' },
    { name: 'Pending', value: pendingCount, amount: pending, color: '#f59e0b' },
    { name: 'Overdue', value: overdueCount, amount: bills.filter(b => b.status === 'overdue').reduce((s, b) => s + b.total, 0), color: '#ef4444' },
  ].filter(d => d.value > 0);

  // Donut — revenue split (collected vs outstanding)
  const totalOutstanding = pending + bills.filter(b => b.status === 'overdue').reduce((s, b) => s + b.total, 0);
  const revenuePieData = [
    { name: 'Collected', value: totalRevenue, color: '#6366f1' },
    { name: 'Outstanding', value: totalOutstanding, color: '#f59e0b' },
  ].filter(d => d.value > 0);

  // Bill flow stages
  const flowData = [
    { stage: 'Bills Created', count: bills.length, color: '#6366f1' },
    { stage: 'Paid', count: paidCount, color: '#10b981' },
    { stage: 'Pending', count: pendingCount, color: '#f59e0b' },
    { stage: 'Overdue', count: overdueCount, color: '#ef4444' },
  ];

  return {
    totalRevenue, pending, overdue, monthRevenue,
    totalBills: bills.length, chartData, sym,
    todayCount, todayTotal, todayPaid,
    dailyData, statusPieData, revenuePieData, flowData,
  };
};

// ── Seed Data ─────────────────────────────────────────────
const SEED_CUSTOMERS: Customer[] = [
  { id: '1', name: 'Murugan Agencies', phone: '9876543210', email: 'murugan@example.com', address: '12 Main Street', city: 'Namakkal', gst: '33BBBBB1111B1Z2', createdAt: '2026-01-10T10:00:00Z' },
  { id: '2', name: 'Selvi Traders', phone: '9123456780', email: 'selvi@example.com', address: '45 Market Road', city: 'Salem', gst: '', createdAt: '2026-02-05T10:00:00Z' },
  { id: '3', name: 'Rajan Stores', phone: '9988776655', email: 'rajan@example.com', address: '7 Gandhi Nagar', city: 'Erode', gst: '33CCCCC2222C1Z3', createdAt: '2026-02-20T10:00:00Z' },
];

const SEED_PRODUCTS: Product[] = [
  { id: '1', name: 'Cement Bag (50kg)', description: 'OPC 53 Grade Cement', category: 'Building Material', price: 380, unit: 'Bag', createdAt: '2026-01-01T00:00:00Z' },
  { id: '2', name: 'Steel Rod (12mm)', description: 'TMT Steel Rod per kg', category: 'Building Material', price: 68, unit: 'Kg', createdAt: '2026-01-01T00:00:00Z' },
  { id: '3', name: 'River Sand', description: 'M-Sand / River Sand', category: 'Aggregate', price: 3200, unit: 'Lorry', createdAt: '2026-01-01T00:00:00Z' },
  { id: '4', name: 'Blue Metal (20mm)', description: 'Crushed stone aggregate', category: 'Aggregate', price: 2800, unit: 'Lorry', createdAt: '2026-01-01T00:00:00Z' },
  { id: '5', name: 'Bricks (1000 nos)', description: 'Red clay bricks', category: 'Building Material', price: 7000, unit: 'Thousand', createdAt: '2026-01-01T00:00:00Z' },
];

const today = new Date();
const fmt = (d: Date) => d.toISOString().split('T')[0];
const daysAgo = (n: number) => { const d = new Date(today); d.setDate(d.getDate() - n); return d; };

const SEED_BILLS: Bill[] = [
  {
    id: 'b1', billNumber: 'NGP-1001', date: fmt(daysAgo(2)), dueDate: fmt(daysAgo(-13)),
    customer: SEED_CUSTOMERS[0], status: 'paid',
    items: [{ id: 'i1', name: 'Cement Bag (50kg)', description: 'OPC 53 Grade', qty: 50, unit: 'Bag', rate: 380, amount: 19000 }],
    subtotal: 19000, taxRate: 18, taxAmount: 3420, discountType: 'fixed', discountValue: 0, discountAmount: 0, total: 22420,
    notes: 'Thank you for your business!', createdAt: daysAgo(2).toISOString(),
  },
  {
    id: 'b2', billNumber: 'NGP-1002', date: fmt(daysAgo(10)), dueDate: fmt(daysAgo(-5)),
    customer: SEED_CUSTOMERS[1], status: 'pending',
    items: [
      { id: 'i2', name: 'Steel Rod (12mm)', description: 'TMT Steel', qty: 200, unit: 'Kg', rate: 68, amount: 13600 },
      { id: 'i3', name: 'Blue Metal (20mm)', description: 'Aggregate', qty: 1, unit: 'Lorry', rate: 2800, amount: 2800 },
    ],
    subtotal: 16400, taxRate: 18, taxAmount: 2952, discountType: 'percent', discountValue: 5, discountAmount: 820, total: 18532,
    notes: '', createdAt: daysAgo(10).toISOString(),
  },
  {
    id: 'b3', billNumber: 'NGP-1003', date: fmt(daysAgo(20)), dueDate: fmt(daysAgo(5)),
    customer: SEED_CUSTOMERS[2], status: 'overdue',
    items: [{ id: 'i4', name: 'River Sand', description: 'M-Sand', qty: 2, unit: 'Lorry', rate: 3200, amount: 6400 }],
    subtotal: 6400, taxRate: 18, taxAmount: 1152, discountType: 'fixed', discountValue: 0, discountAmount: 0, total: 7552,
    notes: 'Urgent delivery requested', createdAt: daysAgo(20).toISOString(),
  },
];
