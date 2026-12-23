'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { reportClientError } from '@/lib/error-reporting';

export default function Error({ error, reset }: { error: Error & { digest?: string; requestId?: string }; reset: () => void }) {
  useEffect(() => {
    reportClientError(error);
  }, [error]);

  const ref = error?.requestId || error?.digest;

  return (
    <div className="min-h-screen bg-white flex items-center justify-center px-4">
      <div className="max-w-md w-full text-center">
        <p className="text-sm font-medium text-blue-700 mb-2">Something went wrong</p>
        <h1 className="text-2xl font-bold text-charcoal">We could not load this page</h1>
        <p className="mt-3 text-gray-600">Please try again. If the problem continues, contact EV Academy support.</p>
        {ref ? <p className="mt-4 text-xs text-gray-500">Reference: <span className="font-mono">{ref}</span></p> : null}
        <div className="mt-6 flex items-center justify-center gap-3">
          <button onClick={reset} className="px-5 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700">Try again</button>
          <Link href="/" className="px-5 py-3 border border-gray-300 text-charcoal rounded-lg hover:bg-gray-50">Go home</Link>
        </div>
      </div>
    </div>
  );
}
