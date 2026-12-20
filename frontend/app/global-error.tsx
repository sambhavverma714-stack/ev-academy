'use client';

import { useEffect } from 'react';
import { reportClientError } from '@/lib/error-reporting';

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    reportClientError(error);
  }, [error]);

  return (
    <html>
      <body>
        <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, fontFamily: 'Arial, sans-serif' }}>
          <div style={{ maxWidth: 480, textAlign: 'center' }}>
            <h1 style={{ fontSize: 28, marginBottom: 12 }}>Something went wrong</h1>
            <p style={{ color: '#555' }}>Please refresh the page. If the problem continues, contact EV Academy support.</p>
            <button onClick={reset} style={{ marginTop: 20, padding: '12px 20px', background: '#2563eb', color: '#fff', border: 0, borderRadius: 8 }}>Try again</button>
          </div>
        </div>
      </body>
    </html>
  );
}
