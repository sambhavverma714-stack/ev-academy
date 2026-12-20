'use client';

import { useEffect, useState } from 'react';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5050';

export default function StatusPage() {
  const [data, setData] = useState<any>(null);
  const [err, setErr] = useState('');

  useEffect(() => {
    fetch(`${API}/api/status`, { cache: 'no-store' })
      .then(r => r.json())
      .then(setData)
      .catch(e => setErr(e.message || 'Failed'));
  }, []);

  return (
    <main className="min-h-screen bg-white pt-28 pb-16 px-4">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-3xl font-bold text-charcoal">EV Academy status</h1>
        <p className="mt-2 text-gray-600">Public service status (no secrets).</p>
        <div className="mt-6 border border-gray-200 rounded-lg p-5 bg-soft-white">
          <p className="text-sm"><span className="font-medium">Frontend:</span> ok</p>
          {err && <p className="text-sm mt-2 text-red-700">Backend check failed: {err}</p>}
          {data && (
            <>
              <p className="text-sm mt-2"><span className="font-medium">Backend:</span> {data.status}</p>
              <p className="text-sm mt-2"><span className="font-medium">Database:</span> {data.db}</p>
              <p className="text-sm mt-2"><span className="font-medium">Time:</span> {data.time}</p>
            </>
          )}
          {!data && !err && <p className="text-sm mt-2 text-gray-500">Checking backend...</p>}
        </div>
      </div>
    </main>
  );
}
