import { API_URL } from './config';

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'student';
  emailVerified: boolean;
}

export interface CourseSummary {
  id: string;
  title: string;
  level: string;
  hours: number;
  passingScore: number;
  description: string;
  price: number;
  moduleCount: number;
  rating?: { average: number; count: number };
}

export interface CoursePreview {
  id: string;
  title: string;
  level: string;
  hours: number;
  passingScore: number;
  description: string;
  price: number;
  modules: { id: string; title: string }[];
  questionCount: number;
  rating?: { average: number; count: number };
}

export interface CertificateRecord {
  id: string;
  userName: string;
  courseTitle: string;
  issuedAt: string;
  revoked: boolean;
}

export interface CertificateVerifyResult {
  valid: boolean;
  revoked?: boolean;
  certificate?: CertificateRecord;
  message?: string;
  error?: string;
}

export class ApiError extends Error {
  status: number;
  data: any;
  constructor(status: number, message: string, data?: any) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

async function request<T>(
  path: string,
  opts: { method?: string; body?: unknown; token?: string } = {}
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  let res: Response;
  try {
    res = await fetch(API_URL + path, {
      method: opts.method || 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...(opts.token ? { Authorization: `Bearer ${opts.token}` } : {}),
      },
      body: opts.body ? JSON.stringify(opts.body) : undefined,
      signal: controller.signal,
    });
  } catch {
    throw new ApiError(0, "Can't reach the server. Check your connection and the API address in .env.");
  } finally {
    clearTimeout(timer);
  }

  let data: any = null;
  try {
    data = await res.json();
  } catch {
    // no JSON body
  }
  if (!res.ok) {
    throw new ApiError(res.status, data?.error || 'Something went wrong. Please try again.', data);
  }
  return data as T;
}

export const api = {
  sendOtp: (email: string) =>
    request<{ ok: boolean; expiresIn: number; resendIn: number }>('/api/auth/send-otp', {
      method: 'POST',
      body: { email },
    }),

  verifyOtp: (email: string, code: string) =>
    request<{ token: string; user: User; isNewUser: boolean }>('/api/auth/verify-otp', {
      method: 'POST',
      body: { email, code },
    }),

  me: (token: string) => request<{ user: User }>('/api/auth/me', { token }),

  // Public catalogue
  courses: () => request<{ courses: CourseSummary[] }>('/api/courses'),

  coursePreview: (id: string) => request<{ course: CoursePreview }>(`/api/courses/${encodeURIComponent(id)}/preview`),

  verifyCertificate: (id: string) =>
    request<CertificateVerifyResult>(`/api/certificates/verify/${encodeURIComponent(id.trim().toUpperCase())}`),
};
