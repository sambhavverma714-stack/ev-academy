'use client';

import { useEffect } from 'react';
import { reportClientError } from '@/lib/error-reporting';

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    reportClientError(error);
  }, [error]);

  return (
    <div className="min-h-screen bg-white flex items-center justify-center px-4">
      <div className="max-w-md w-full text-center">
        <h1 className="text-2xl font-bold text-charcoal">Something went wrong</h1>
        <p className="mt-3 text-gray-600">We could not load this page. Please try again.</p>
        <button onClick={reset} className="mt-6 px-5 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700">Try again</button>
      </div>
    </div>
  );
}
