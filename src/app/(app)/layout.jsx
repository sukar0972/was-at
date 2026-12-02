'use client';

import { usePathname } from 'next/navigation';
import { useAuth } from '@/lib/AuthContext';
import { Layout } from '@/components/Layout';
import { Redirect } from '@/components/Redirect';
import { Spinner } from '@/components/Modal';

const ADMIN_ONLY = ['/admin'];

export default function AppLayout({ children }) {
  const { user, isLoading } = useAuth();
  const pathname = usePathname();

  if (isLoading) return <Spinner className="min-vh-100" />;
  if (!user) return <Redirect to="/login" />;
  if (ADMIN_ONLY.includes(pathname) && !user.is_admin) return <Redirect to="/dashboard" />;

  return <Layout>{children}</Layout>;
}
