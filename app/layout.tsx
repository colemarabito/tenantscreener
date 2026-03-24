import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'TenantScreener — Free Tenant Screening for Ohio Landlords',
  description: 'Screen tenants with industry-standard criteria. Income verification, rental history scoring, Ohio-compliant recommendations. Free, no signup.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-gray-50 text-gray-900 antialiased">{children}</body>
    </html>
  );
}
