import { AppShell } from '@/components/AppShell';
import { AuthProvider } from '@/components/AuthProvider';

export default function WorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthProvider>
      <AppShell>{children}</AppShell>
    </AuthProvider>
  );
}
