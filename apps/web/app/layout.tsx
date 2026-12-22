import type { Metadata } from 'next';
import './globals.css';
import { ToastProvider } from '@/components/Toast';

export const metadata: Metadata = {
  title: {
    default: 'LabelRadar — B2B Prospecting OS',
    template: '%s · LabelRadar',
  },
  description:
    'Nền tảng tự động hóa tìm kiếm khách hàng B2B cho ngành tem nhãn: chuẩn hóa thương hiệu, map nhà máy, quản lý đầu mối và theo dõi outreach.',
  icons: [{ rel: 'icon', url: '/icon.svg' }],
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="vi">
      <body className="font-sans antialiased">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
