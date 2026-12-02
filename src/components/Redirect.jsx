'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Spinner } from './Modal';

/** Client-side replace-navigation (the App Router equivalent of react-router's <Navigate replace />). */
export function Redirect({ to }) {
  const router = useRouter();
  useEffect(() => { router.replace(to); }, [router, to]);
  return <Spinner className="min-vh-100" />;
}
