'use client';

import { usePathname } from 'next/navigation';
import { useAuth } from '@/lib/AuthContext';
import { Redirect } from '@/components/Redirect';
import { Spinner } from '@/components/Modal';

/** Login and signup are only for signed-out visitors. */
export default function AuthLayout({ children }) {
  const { user, isLoading } = useAuth();
  const pathname = usePathname();

  if (isLoading) return <Spinner className="min-vh-100" />;
  if (user) return <Redirect to={pathname === '/login' && user.is_admin ? '/admin' : '/dashboard'} />;
  return children;
}
