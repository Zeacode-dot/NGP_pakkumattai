import * as XLSX from 'xlsx';
import type { Bill } from './storage';
import { getBills, getSettings } from './storage';

// ── Single Bill XLS ───────────────────────────────────────
export const downloadBillXLS = (bill: Bill) => {
  const settings = getSettings();
  const sym = settings.currencySymbol;
  const wb = XLSX.utils.book_new();

  const rows: unknown[][] = [
    [`${settings.companyName} — INVOICE`],
    [],
    ['Invoice No', bill.billNumber, '', 'Date', bill.date],
    ['Status', bill.status.toUpperCase(), '', 'Due Date', bill.dueDate],
    [],
    ['--- BILL TO ---'],
    ['Name', bill.customer.name],
    ['Phone', bill.customer.phone],
    ['Email', bill.customer.email],
    ['Address', bill.customer.address],
    bill.customer.gst ? ['GST', bill.customer.gst] : [],
    [],
    ['#', 'Item', 'Description', 'Unit', 'Qty', `Rate (${sym})`, `Amount (${sym})`],
    ...bill.items.map((it, i) => [i + 1, it.name, it.description, it.unit, it.qty, it.rate, it.amount]),
    [],
    ['', '', '', '', '', 'Subtotal', bill.subtotal],
  ];
  if (bill.discountAmount > 0) {
    rows.push(['', '', '', '', '', `Discount`, -bill.discountAmount]);
  }
  rows.push(
    ['', '', '', '', '', `GST ${bill.taxRate}%`, bill.taxAmount],
    ['', '', '', '', '', 'TOTAL', bill.total],
  );
  if (bill.notes) rows.push([], ['Notes', bill.notes]);

  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws['!cols'] = [{ wch: 15 }, { wch: 28 }, { wch: 28 }, { wch: 12 }, { wch: 8 }, { wch: 16 }, { wch: 16 }];
  XLSX.utils.book_append_sheet(wb, ws, 'Invoice');
  XLSX.writeFile(wb, `${bill.billNumber}.xlsx`);
};

// ── All Bills XLS ─────────────────────────────────────────
export const downloadAllBillsXLS = () => {
  const settings = getSettings();
  const bills = getBills();
  const sym = settings.currencySymbol;
  const wb = XLSX.utils.book_new();

  // Summary sheet
  const summaryRows: unknown[][] = [
    [`${settings.companyName} — All Bills Report`],
    [`Generated: ${new Date().toLocaleString('en-IN')}`],
    [],
    ['Bill No', 'Date', 'Due Date', 'Customer', 'Phone', 'City', 'Subtotal', 'Tax', 'Discount', 'Total', 'Status'],
    ...bills.map(b => [
      b.billNumber, b.date, b.dueDate,
      b.customer.name, b.customer.phone, b.customer.city,
      b.subtotal, b.taxAmount, b.discountAmount, b.total, b.status.toUpperCase(),
    ]),
    [],
    ['', '', '', '', '', 'Total Revenue (Paid)',
      bills.filter(b => b.status === 'paid').reduce((s, b) => s + b.total, 0)
    ],
    ['', '', '', '', '', 'Total Pending',
      bills.filter(b => b.status === 'pending').reduce((s, b) => s + b.total, 0)
    ],
  ];

  const ws = XLSX.utils.aoa_to_sheet(summaryRows);
  ws['!cols'] = [
    { wch: 14 }, { wch: 12 }, { wch: 12 }, { wch: 24 }, { wch: 14 }, { wch: 16 },
    { wch: 14 }, { wch: 12 }, { wch: 12 }, { wch: 14 }, { wch: 12 },
  ];
  XLSX.utils.book_append_sheet(wb, ws, 'All Bills');

  // Items sheet
  const itemRows: unknown[][] = [
    ['Bill No', 'Customer', 'Date', 'Item', 'Description', 'Unit', 'Qty', `Rate (${sym})`, `Amount (${sym})`],
    ...bills.flatMap(b =>
      b.items.map(it => [b.billNumber, b.customer.name, b.date, it.name, it.description, it.unit, it.qty, it.rate, it.amount])
    ),
  ];
  const ws2 = XLSX.utils.aoa_to_sheet(itemRows);
  ws2['!cols'] = [{ wch: 14 }, { wch: 22 }, { wch: 12 }, { wch: 28 }, { wch: 28 }, { wch: 10 }, { wch: 8 }, { wch: 12 }, { wch: 14 }];
  XLSX.utils.book_append_sheet(wb, ws2, 'Items Detail');

  XLSX.writeFile(wb, `NGP_Bills_${new Date().toISOString().split('T')[0]}.xlsx`);
};
