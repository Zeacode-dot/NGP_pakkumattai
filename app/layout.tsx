import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'NGP Pakkumattai — Billing Admin Panel',
  description: 'Professional billing and invoice management system for NGP Pakkumattai. Generate bills, download PDF/XLS, manage customers and products.',
  keywords: 'billing, invoice, NGP Pakkumattai, admin panel',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
