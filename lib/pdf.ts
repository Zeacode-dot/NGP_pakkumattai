import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { Bill } from './storage';
import { getSettings } from './storage';

export const downloadBillPDF = (bill: Bill) => {
  const settings = getSettings();
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const sym = settings.currencySymbol;
  const pageW = doc.internal.pageSize.getWidth();

  // ── Header gradient band ──────────────────────────────────
  doc.setFillColor(79, 70, 229);
  doc.rect(0, 0, pageW, 40, 'F');

  // Company name
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text(settings.companyName, 15, 16);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(settings.tagline, 15, 22);
  doc.text(settings.address, 15, 28);
  doc.text(`Ph: ${settings.phone}  |  Email: ${settings.email}`, 15, 34);
  if (settings.gst) {
    doc.text(`GST: ${settings.gst}`, 15, 39.5);
  }

  // Bill label box
  doc.setFillColor(245, 158, 11);
  doc.roundedRect(pageW - 55, 8, 45, 26, 3, 3, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('INVOICE', pageW - 48, 20);
  doc.setFontSize(10);
  doc.text(bill.billNumber, pageW - 48, 28);

  // ── Bill Info ─────────────────────────────────────────────
  doc.setTextColor(30, 30, 30);
  doc.setFontSize(9);

  // Status badge
  const statusColor: Record<string, [number, number, number]> = {
    paid: [16, 185, 129], pending: [245, 158, 11], overdue: [239, 68, 68],
  };
  const [r, g, b] = statusColor[bill.status] || [100, 100, 100];
  doc.setFillColor(r, g, b);
  doc.roundedRect(15, 46, 22, 7, 2, 2, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text(bill.status.toUpperCase(), 17, 51.5);

  // Dates row
  doc.setTextColor(80, 80, 80);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(`Date: ${bill.date}`, pageW - 75, 50);
  doc.text(`Due: ${bill.dueDate}`, pageW - 75, 56);

  // ── Bill To ───────────────────────────────────────────────
  doc.setFillColor(245, 247, 252);
  doc.rect(15, 60, (pageW / 2) - 20, 36, 'F');
  doc.setTextColor(99, 102, 241);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('BILL TO', 18, 67);
  doc.setTextColor(30, 30, 30);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text(bill.customer.name, 18, 74);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(bill.customer.address, 18, 80);
  doc.text(`${bill.customer.city}`, 18, 86);
  doc.text(`Ph: ${bill.customer.phone}`, 18, 91);
  if (bill.customer.gst) doc.text(`GST: ${bill.customer.gst}`, 18, 97);

  // ── Items Table ───────────────────────────────────────────
  autoTable(doc, {
    startY: 104,
    head: [['#', 'Item / Description', 'Unit', 'Qty', `Rate (${sym})`, `Amount (${sym})`]],
    body: bill.items.map((item, i) => [
      i + 1,
      item.description ? `${item.name}\n${item.description}` : item.name,
      item.unit,
      item.qty,
      item.rate.toLocaleString('en-IN', { minimumFractionDigits: 2 }),
      item.amount.toLocaleString('en-IN', { minimumFractionDigits: 2 }),
    ]),
    headStyles: {
      fillColor: [79, 70, 229], textColor: [255, 255, 255],
      fontStyle: 'bold', fontSize: 9, halign: 'center',
    },
    bodyStyles: { fontSize: 9, textColor: [50, 50, 50] },
    columnStyles: {
      0: { halign: 'center', cellWidth: 10 },
      1: { cellWidth: 70 },
      2: { halign: 'center', cellWidth: 20 },
      3: { halign: 'center', cellWidth: 15 },
      4: { halign: 'right', cellWidth: 28 },
      5: { halign: 'right', cellWidth: 28 },
    },
    alternateRowStyles: { fillColor: [249, 250, 255] },
    margin: { left: 15, right: 15 },
  });

  // ── Totals ────────────────────────────────────────────────
  const finalY = (doc as any).lastAutoTable.finalY + 6;
  const totalsX = pageW - 80;
  const totalsW = 65;

  const row = (label: string, value: string, bold = false, highlight = false) => {
    if (highlight) {
      doc.setFillColor(79, 70, 229);
      doc.rect(totalsX - 5, finalY + rowH - 2, totalsW + 10, 9, 'F');
      doc.setTextColor(255, 255, 255);
    } else {
      doc.setTextColor(60, 60, 60);
    }
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(bold ? 10 : 9);
    doc.text(label, totalsX, finalY + rowH + 5);
    doc.text(value, totalsX + totalsW, finalY + rowH + 5, { align: 'right' });
    rowH += 9;
  };

  let rowH = 0;
  row('Subtotal', `${sym} ${bill.subtotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`);
  if (bill.discountAmount > 0) row(`Discount (${bill.discountType === 'percent' ? bill.discountValue + '%' : 'flat'})`, `- ${sym} ${bill.discountAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`);
  row(`GST (${bill.taxRate}%)`, `${sym} ${bill.taxAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`);
  row('TOTAL', `${sym} ${bill.total.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`, true, true);

  // ── Notes ─────────────────────────────────────────────────
  const noteY = finalY + rowH + 14;
  if (bill.notes) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(99, 102, 241);
    doc.text('Notes:', 15, noteY);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(80, 80, 80);
    doc.text(bill.notes, 15, noteY + 6);
  }

  // ── Footer ────────────────────────────────────────────────
  const footerY = doc.internal.pageSize.getHeight() - 14;
  doc.setFillColor(79, 70, 229);
  doc.rect(0, footerY, pageW, 14, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text('Thank you for your business!', pageW / 2, footerY + 6, { align: 'center' });
  doc.text(`${settings.companyName} | ${settings.phone} | ${settings.email}`, pageW / 2, footerY + 11, { align: 'center' });

  doc.save(`${bill.billNumber}.pdf`);
};
