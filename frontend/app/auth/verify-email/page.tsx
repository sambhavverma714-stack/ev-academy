'use client';
import { Suspense } from "react";

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Zap, Mail, Send, CheckCircle, Loader2 } from 'lucide-react';
import { authApi } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';

function VerifyEmailPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, refreshUser } = useAuth();
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [status, setStatus] = useState<'loading' | 'verified' | 'pending' | 'error'>('loading');
  const [message, setMessage] = useState('');
  const [resendTimer, setResendTimer] = useState(0);

  const token = searchParams.get('token');

  useEffect(() => {
    if (token) {
      verifyToken(token);
    } else if (user) {
      if (user.emailVerified) {
        setStatus('verified');
        setMessage('Your email is already verified!');
      } else {
        setStatus('pending');
      }
    } else {
      router.push('/auth/login');
    }
  }, [token, user, router]);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (resendTimer > 0) {
      interval = setInterval(() => {
        setResendTimer((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [resendTimer]);

  const verifyToken = async (token: string) => {
    setLoading(true);
    try {
      await authApi.verifyEmail(token);
      await refreshUser();
      setStatus('verified');
      setMessage('Email verified successfully!');
    } catch (err: any) {
      setStatus('error');
      setMessage(err.message || 'Verification link is invalid or expired.');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setResending(true);
    try {
      await authApi.resendVerification();
      setResendTimer(60);
      setMessage('Verification email sent!');
    } catch (err: any) {
      setMessage(err.message || 'Failed to resend verification email.');
    } finally {
      setResending(false);
    }
  };

  if (status === 'loading') {
    return (
      <div className="min-h-screen bg-soft-white flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-12 w-12 animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">Verifying your email...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-soft-white flex items-center justify-center px-4 pb-16 pt-28">
      <div className="max-w-md w-full">
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center space-x-2 mb-6">
            <Zap className="h-10 w-10 text-blue-600" />
            <span className="text-2xl font-bold text-charcoal">EV Training School</span>
          </Link>
        </div>

        <div className="bg-white p-8 rounded-lg shadow-sm border border-gray-200 text-center">
          {status === 'verified' ? (
            <>
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <CheckCircle className="h-8 w-8 text-green-600" />
              </div>
              <h1 className="text-2xl font-bold text-charcoal mb-2">Email Verified!</h1>
              <p className="text-gray-600 mb-6">{message}</p>
              <Link
                href="/student/dashboard"
                className="inline-flex items-center justify-center space-x-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
              >
                Go to Dashboard
              </Link>
            </>
          ) : status === 'pending' ? (
            <>
              <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <Mail className="h-8 w-8 text-blue-600" />
              </div>
              <h1 className="text-2xl font-bold text-charcoal mb-2">Verify Your Email</h1>
              <p className="text-gray-600 mb-6">
                We've sent a verification link to <strong>{user?.email}</strong>. 
                Please check your inbox and click the link to verify your account.
              </p>

              {message && (
                <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg text-sm text-blue-800">
                  {message}
                </div>
              )}

              <button
                onClick={handleResend}
                disabled={resending || resendTimer > 0}
                className="inline-flex items-center justify-center space-x-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed mb-4"
              >
                {resending ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" />
                    <span>Sending...</span>
                  </>
                ) : resendTimer > 0 ? (
                  <span>Resend in {resendTimer}s</span>
                ) : (
                  <>
                    <Send className="h-5 w-5" />
                    <span>Resend Email</span>
                  </>
                )}
              </button>

              <p className="text-sm text-gray-500">
                Didn't receive the email? Check your spam folder or contact support.
              </p>
            </>
          ) : (
            <>
              <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <Mail className="h-8 w-8 text-red-600" />
              </div>
              <h1 className="text-2xl font-bold text-charcoal mb-2">Verification Failed</h1>
              <p className="text-gray-600 mb-6">{message}</p>
              <div className="space-y-3">
                <button
                  onClick={handleResend}
                  disabled={resending || resendTimer > 0}
                  className="w-full inline-flex items-center justify-center space-x-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {resending ? (
                    <>
                      <Loader2 className="h-5 w-5 animate-spin" />
                      <span>Sending...</span>
                    </>
                  ) : resendTimer > 0 ? (
                    <span>Resend in {resendTimer}s</span>
                  ) : (
                    <>
                      <Send className="h-5 w-5" />
                      <span>Request New Link</span>
                    </>
                  )}
                </button>
                <Link
                  href="/auth/login"
                  className="block w-full px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium"
                >
                  Back to Login
                </Link>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * The page reads query parameters, which are only available at request time.
 * The Suspense boundary lets the rest of the layout prerender immediately.
 */
export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-soft-white" />}>
      <VerifyEmailPageContent />
    </Suspense>
  );
}
