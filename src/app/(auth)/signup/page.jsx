import { Suspense } from 'react';
import { Signup } from '@/views/Signup';
import { Spinner } from '@/components/Modal';

export const metadata = { title: 'Create an account · was-at' };

export default function Page() {
  // useSearchParams needs a Suspense boundary in the App Router
  return (
    <Suspense fallback={<Spinner className="min-vh-100" />}>
      <Signup />
    </Suspense>
  );
}
