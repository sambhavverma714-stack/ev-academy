'use client';

import { useEffect } from 'react';
import { reportClientError } from '@/lib/error-reporting';

export default function GlobalError({ error, reset }: { error: Error & { digest?: string; requestId?: string }; reset: () => void }) {
  useEffect(() => {
    reportClientError(error);
  }, [error]);

  const ref = error?.requestId || error?.digest;

  return (
    <html lang="en">
      <body>
        <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, fontFamily: 'Arial, sans-serif', background: '#fff', color: '#111' }}>
          <div style={{ maxWidth: 480, textAlign: 'center' }}>
            <p style={{ fontSize: 13, color: '#2563eb', marginBottom: 8 }}>Something went wrong</p>
            <h1 style={{ fontSize: 28, marginBottom: 12 }}>We could not load this page</h1>
            <p style={{ color: '#555', lineHeight: 1.5 }}>Please try again. If the problem continues, contact EV Academy support.</p>
            {ref ? <p style={{ marginTop: 16, fontSize: 12, color: '#777' }}>Reference: <span style={{ fontFamily: 'monospace' }}>{ref}</span></p> : null}
            <div style={{ marginTop: 20, display: 'flex', gap: 12, justifyContent: 'center' }}>
              <button onClick={reset} style={{ padding: '12px 20px', background: '#2563eb', color: '#fff', border: 0, borderRadius: 8, cursor: 'pointer' }}>Try again</button>
              <a href="/" style={{ padding: '12px 20px', border: '1px solid #ccc', color: '#111', borderRadius: 8, textDecoration: 'none' }}>Go home</a>
            </div>
          </div>
        </div>
      </body>
    </html>
  );
}
