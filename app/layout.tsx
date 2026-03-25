import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'TenantScreener — Free Tenant Screening for Ohio Landlords',
  description: 'Screen tenants with industry-standard criteria. Income verification, rental history scoring, Ohio-compliant recommendations. Free, no signup.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-gray-50 text-gray-900 antialiased">{children}<div style={{textAlign:"center",padding:"16px",fontSize:"12px"}}><a href="https://landlordsuite.vercel.app" style={{color:"#9ca3af",textDecoration:"none"}}>Part of <span style={{fontWeight:600,color:"#94a3b8"}}>LandlordSuite</span></a></div></body>
    </html>
  );
}
