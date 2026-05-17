import { getBills, getCustomers, getProducts, getDashboardStats, getSettings } from './storage';

export interface ChatMessage {
  id: string;
  role: 'bot' | 'user';
  text: string;
  time: string;
}

const now = () => new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });

const fmt = (n: number, sym = '₹') =>
  `${sym}${n.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;

type Rule = { patterns: RegExp[]; response: () => string };

const RULES: Rule[] = [
  {
    patterns: [/hello|hi|hey|namaste|vanakkam/i],
    response: () => `👋 Vanakkam! I'm NGP's billing assistant. I can help you with:\n\n• Revenue & bill stats\n• Customer details\n• Product prices\n• Bill information\n\nWhat do you need?`,
  },
  {
    patterns: [/total revenue|how much.*earned|total.*paid|revenue/i],
    response: () => {
      const { totalRevenue, sym } = getDashboardStats();
      return `💰 Total collected revenue: **${fmt(totalRevenue, sym)}**\nThis includes all bills marked as "Paid".`;
    },
  },
  {
    patterns: [/pending|unpaid|outstanding/i],
    response: () => {
      const bills = getBills().filter(b => b.status === 'pending');
      const total = bills.reduce((s, b) => s + b.total, 0);
      const { sym } = getDashboardStats();
      return `⏳ Pending Bills: **${bills.length}**\nTotal pending amount: **${fmt(total, sym)}**\n\nCustomers:\n${bills.map(b => `• ${b.customer.name} — ${fmt(b.total, sym)}`).join('\n')}`;
    },
  },
  {
    patterns: [/overdue|overdu/i],
    response: () => {
      const bills = getBills().filter(b => b.status === 'overdue');
      const total = bills.reduce((s, b) => s + b.total, 0);
      const { sym } = getDashboardStats();
      return `🚨 Overdue Bills: **${bills.length}**\nTotal: **${fmt(total, sym)}**\n\n${bills.map(b => `• ${b.billNumber} — ${b.customer.name} — ${fmt(b.total, sym)}`).join('\n') || 'None'}`;
    },
  },
  {
    patterns: [/how many bill|total bill|bill count/i],
    response: () => {
      const bills = getBills();
      const paid = bills.filter(b => b.status === 'paid').length;
      const pending = bills.filter(b => b.status === 'pending').length;
      const overdue = bills.filter(b => b.status === 'overdue').length;
      return `📊 Bill Summary:\n\n• Total: ${bills.length}\n• ✅ Paid: ${paid}\n• ⏳ Pending: ${pending}\n• 🚨 Overdue: ${overdue}`;
    },
  },
  {
    patterns: [/this month|monthly|month revenue/i],
    response: () => {
      const { monthRevenue, sym } = getDashboardStats();
      const bills = getBills();
      const thisM = bills.filter(b => {
        const d = new Date(b.createdAt); const n = new Date();
        return d.getMonth() === n.getMonth() && d.getFullYear() === n.getFullYear();
      });
      return `📅 This Month:\n\n• Bills created: ${thisM.length}\n• Revenue collected: ${fmt(monthRevenue, sym)}`;
    },
  },
  {
    patterns: [/customer|client/i],
    response: () => {
      const customers = getCustomers();
      const bills = getBills();
      const top = customers
        .map(c => ({ name: c.name, total: bills.filter(b => b.customer.id === c.id && b.status === 'paid').reduce((s, b) => s + b.total, 0) }))
        .sort((a, b) => b.total - a.total)
        .slice(0, 5);
      const { sym } = getDashboardStats();
      return `👥 Customers: **${customers.length} total**\n\nTop customers by revenue:\n${top.map((c, i) => `${i + 1}. ${c.name} — ${fmt(c.total, sym)}`).join('\n')}`;
    },
  },
  {
    patterns: [/product|item|service|price list|catalog/i],
    response: () => {
      const products = getProducts();
      const { sym } = getDashboardStats();
      return `📦 Products/Services: **${products.length} items**\n\n${products.slice(0, 6).map(p => `• ${p.name}: ${fmt(p.price, sym)}/${p.unit}`).join('\n')}`;
    },
  },
  {
    patterns: [/latest bill|recent bill|last bill/i],
    response: () => {
      const bills = getBills().sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      const latest = bills[0];
      if (!latest) return 'No bills found yet.';
      const { sym } = getDashboardStats();
      return `🧾 Latest Bill: **${latest.billNumber}**\n\n• Customer: ${latest.customer.name}\n• Amount: ${fmt(latest.total, sym)}\n• Status: ${latest.status.toUpperCase()}\n• Date: ${latest.date}`;
    },
  },
  {
    patterns: [/settings|company|gst number|tax rate/i],
    response: () => {
      const s = getSettings();
      return `⚙️ Company Info:\n\n• Name: ${s.companyName}\n• Phone: ${s.phone}\n• Email: ${s.email}\n• GST: ${s.gst}\n• Tax Rate: ${s.taxRate}%\n• Bill Prefix: ${s.billPrefix}`;
    },
  },
  {
    patterns: [/help|what can you|commands/i],
    response: () =>
      `🤖 I can help with:\n\n• "Total revenue"\n• "Pending bills"\n• "Overdue bills"\n• "This month stats"\n• "Customer list"\n• "Product prices"\n• "Latest bill"\n• "Company settings"`,
  },
];

export const getInitialMessage = (): ChatMessage => ({
  id: crypto.randomUUID(),
  role: 'bot',
  text: `👋 Vanakkam! I'm the NGP Billing Assistant.\n\nAsk me about revenue, bills, customers, or products!`,
  time: now(),
});

export const getBotReply = (input: string): ChatMessage => {
  const text = input.trim();
  for (const rule of RULES) {
    if (rule.patterns.some(p => p.test(text))) {
      return { id: crypto.randomUUID(), role: 'bot', text: rule.response(), time: now() };
    }
  }
  return {
    id: crypto.randomUUID(), role: 'bot',
    text: `🤔 I didn't understand that. Try asking:\n• "Total revenue"\n• "Pending bills"\n• "Customer list"\n\nOr type "help" for all commands.`,
    time: now(),
  };
};

export const QUICK_CHIPS = [
  'Total revenue', 'Pending bills', 'Overdue bills',
  'This month', 'Customer list', 'Product prices',
];
