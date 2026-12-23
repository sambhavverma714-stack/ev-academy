// Centralized API client for backend communication

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5050';

export class ApiError extends Error {
  constructor(public status: number, message: string, public requestId?: string) {
    super(message);
    this.name = 'ApiError';
  }
}

function makeRequestId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return 'r-' + Math.random().toString(16).slice(2) + Date.now().toString(16);
}

async function request<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`;
  const token = typeof window !== 'undefined'
    ? localStorage.getItem('auth_token')
    : null;

  const requestId = makeRequestId();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-Request-Id': requestId,
    ...(options.headers as Record<string, string> | undefined),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(url, {
    ...options,
    headers,
  });

  const responseRequestId = response.headers.get('x-request-id') || requestId;
  const contentType = response.headers.get('content-type');
  const isJson = contentType?.includes('application/json');

  let data;
  if (isJson) {
    data = await response.json();
  } else {
    data = await response.text();
  }

  if (!response.ok) {
    const errorMessage = isJson ? (data.error || data.message || response.statusText) : response.statusText;
    const err = new ApiError(response.status, errorMessage, isJson ? (data.requestId || responseRequestId) : responseRequestId);
    throw err;
  }

  return data as T;
}

// Auth API
export const authApi = {
  register: (name: string, email: string, password: string, acquisition?: any) =>
    request<{ token: string; user: any }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password, ...(acquisition ? { acquisition } : {}) }),
    }),

  login: (email: string, password: string) =>
    request<{ token: string; user: any }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  me: () =>
    request<{ user: any }>('/api/auth/me'),

  verifyEmail: (token: string) =>
    request<{ ok: boolean; user: any }>('/api/auth/verify-email', {
      method: 'POST',
      body: JSON.stringify({ token }),
    }),

  resendVerification: () =>
    request<{ ok: boolean; alreadyVerified?: boolean }>('/api/auth/resend-verification', {
      method: 'POST',
    }),

  resetPassword: (token: string, password: string) =>
    request<{ ok: boolean }>('/api/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ token, password }),
    }),

  changePassword: (currentPassword: string, newPassword: string) =>
    request<{ message: string }>('/api/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    }),

  updateProfile: (name: string) =>
    request<{ user: any }>('/api/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify({ name }),
    }),
};

// Courses API
export const coursesApi = {
  getAll: () =>
    request<{ courses: any[] }>('/api/courses'),

  getPreview: (id: string) =>
    request<{ course: any }>('/api/courses/' + id + '/preview'),

  getMyProgress: () =>
    request<{ progress: any[] }>('/api/courses/my/progress'),

  getCourse: (id: string) =>
    request<{ locked: boolean; course: any; progress: any }>('/api/courses/' + id),

  completeModule: (courseId: string, moduleId: string) =>
    request<{ progress: any }>(`/api/courses/${courseId}/modules/${moduleId}/complete`, {
      method: 'POST',
    }),

  getAssessment: (courseId: string) =>
    request<{ passingScore: number; questions: any[] }>(`/api/courses/${courseId}/assessment`),

  submitAssessment: (courseId: string, answers: Record<string, number>) =>
    request<{
      score: number;
      correct: number;
      total: number;
      passed: boolean;
      passingScore: number;
      certificateId: string | null;
      review: any[];
    }>(`/api/courses/${courseId}/assessment`, {
      method: 'POST',
      body: JSON.stringify({ answers }),
    }),
};

// Payments API
export const paymentsApi = {
  getConfig: () =>
    request<{ mode: string; keyId: string | null; currency: string; methods: Record<string, string> }>('/api/payments/config'),

  getMyPayments: () =>
    request<{ payments: any[] }>('/api/payments/me'),

  createOrder: (courseId: string, paymentMethod: string) =>
    request<{
      mode: string;
      paymentId: string;
      orderId: string;
      amount: number;
      paymentMethod: string;
      keyId: string | null;
      courseTitle: string;
    }>('/api/payments/order', {
      method: 'POST',
      body: JSON.stringify({ courseId, paymentMethod }),
    }),

  verifyPayment: (orderId: string, razorpayPaymentId: string, signature: string) =>
    request<{ payment: any }>('/api/payments/verify', {
      method: 'POST',
      body: JSON.stringify({ orderId, razorpayPaymentId, signature }),
    }),

  confirmDemoPayment: (paymentId: string) =>
    request<{ payment: any }>('/api/payments/demo-confirm', {
      method: 'POST',
      body: JSON.stringify({ paymentId }),
    }),
};

// Bookings API
export const bookingsApi = {
  book: (slotId: string) =>
    request<{ booking: any }>('/api/bookings', {
      method: 'POST',
      body: JSON.stringify({ slotId }),
    }),

  cancel: (bookingId: string) =>
    request<{ message: string }>(`/api/bookings/${bookingId}`, {
      method: 'DELETE',
    }),
};

// Certificates API
export const certificatesApi = {
  verify: (id: string) =>
    request<{
      valid: boolean;
      revoked?: boolean;
      certificate?: any;
    }>('/api/certificates/verify/' + id),
};

// Site API
export const siteApi = {
  getAnnouncements: () =>
    request<{ announcements: any[] }>('/api/site/announcements'),

  getFeaturedReviews: () =>
    request<{ reviews: any[] }>('/api/site/reviews/featured'),

  getCourseReviews: (courseId: string) =>
    request<{ reviews: any[]; summary: any }>('/api/site/reviews/' + courseId),

  submitReview: (courseId: string, rating: number, comment: string) =>
    request<{ review: any; summary: any }>('/api/site/reviews/' + courseId, {
      method: 'POST',
      body: JSON.stringify({ rating, comment }),
    }),

  contact: (name: string, email: string, subject: string, message: string) =>
    request<{ message: string }>('/api/site/contact', {
      method: 'POST',
      body: JSON.stringify({ name, email, subject, message }),
    }),

  requestPasswordReset: (email: string) =>
    request<{ message: string }>('/api/site/password-reset-request', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),
};

// Admin API
export const adminApi = {
  getStats: () =>
    request<{
      students: number;
      newStudentsThisWeek: number;
      enrolments: number;
      revenue: number;
      certificates: number;
      upcomingSessions: number;
      upcomingBookings: number;
      perCourse: any[];
    }>('/api/admin/stats'),

  getStudents: (search?: string) =>
    request<{ students: any[] }>('/api/admin/students?search=' + (search || '')),

  updateStudent: (userId: string, data: any) =>
    request<{ student: any }>('/api/admin/students/' + userId, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  getCourses: () =>
    request<{ courses: any[] }>('/api/admin/courses'),

  updateCoursePrice: (courseId: string, price: number) =>
    request<{ course: any }>('/api/admin/courses/' + courseId + '/price', {
      method: 'PUT',
      body: JSON.stringify({ price }),
    }),

  getPayments: () =>
    request<{ payments: any[] }>('/api/admin/payments'),

  // Blog
  getBlogPosts: (params?: { status?: string; q?: string; page?: number }) => {
    const qs = new URLSearchParams();
    if (params?.status) qs.set('status', params.status);
    if (params?.q) qs.set('q', params.q);
    if (params?.page) qs.set('page', String(params.page));
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request<{ posts: any[]; page: number; totalPages: number; total: number; counts: any }>(`/api/admin/blog${suffix}`);
  },
  getBlogPost: (id: string) => request<{ post: any }>(`/api/admin/blog/${id}`),
  createBlogPost: (data: any) => request<{ post: any }>('/api/admin/blog', { method: 'POST', body: JSON.stringify(data) }),
  updateBlogPost: (id: string, data: any) => request<{ post: any }>(`/api/admin/blog/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  publishBlogPost: (id: string) => request<{ post: any }>(`/api/admin/blog/${id}/publish`, { method: 'POST' }),
  scheduleBlogPost: (id: string, publishAt: string) => request<{ post: any }>(`/api/admin/blog/${id}/schedule`, { method: 'POST', body: JSON.stringify({ publishAt }) }),
  unpublishBlogPost: (id: string) => request<{ post: any }>(`/api/admin/blog/${id}/unpublish`, { method: 'POST' }),
  deleteBlogPost: (id: string) => request<{ ok: boolean }>(`/api/admin/blog/${id}`, { method: 'DELETE' }),

  getCertificates: (search?: string) =>
    request<{ certificates: any[] }>('/api/admin/certificates?search=' + (search || '')),

  revokeCertificate: (certId: string) =>
    request<{ certificate: any }>('/api/admin/certificates/' + certId, {
      method: 'PATCH',
      body: JSON.stringify({ revoked: true }),
    }),

  restoreCertificate: (certId: string) =>
    request<{ certificate: any }>('/api/admin/certificates/' + certId, {
      method: 'PATCH',
      body: JSON.stringify({ revoked: false }),
    }),

  getSessions: () =>
    request<{ slots: any[] }>('/api/admin/slots'),

  createSession: (session: any) =>
    request<{ slot: any }>('/api/bookings/slots', {
      method: 'POST',
      body: JSON.stringify(session),
    }),

  updateSession: (sessionId: string, data: any) =>
    request<{ slot: any }>('/api/admin/slots/' + sessionId, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  deleteSession: (sessionId: string) =>
    request<{ message: string }>('/api/admin/slots/' + sessionId, {
      method: 'DELETE',
    }),

  getMessages: () =>
    request<{ messages: any[]; open: number }>('/api/site/admin/messages'),

  handleMessage: (messageId: string, handled: boolean) =>
    request<{ message: any }>('/api/site/admin/messages/' + messageId, {
      method: 'PATCH',
      body: JSON.stringify({ handled }),
    }),

  deleteMessage: (messageId: string) =>
    request<{ message: string }>('/api/site/admin/messages/' + messageId, {
      method: 'DELETE',
    }),

  getAnnouncements: () =>
    request<{ announcements: any[] }>('/api/site/admin/announcements'),

  createAnnouncement: (title: string, body: string) =>
    request<{ announcement: any }>('/api/site/admin/announcements', {
      method: 'POST',
      body: JSON.stringify({ title, body }),
    }),

  deleteAnnouncement: (announcementId: string) =>
    request<{ message: string }>('/api/site/admin/announcements/' + announcementId, {
      method: 'DELETE',
    }),

  getReviews: () =>
    request<{ reviews: any[] }>('/api/site/admin/reviews'),

  deleteReview: (reviewId: string) =>
    request<{ message: string }>('/api/site/admin/reviews/' + reviewId, {
      method: 'DELETE',
    }),

  getProfile: () =>
    request<{ user: any }>('/api/admin/profile'),

  updateProfile: (data: { name?: string; password?: string }) =>
    request<{ user: any }>('/api/admin/profile', {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
};


export const cmsApi = {
  getSettings: () => request<{ settings: any }>('/api/cms/settings'),
  getServices: () => request<{ services: any[] }>('/api/cms/services'),
  getService: (slug: string) => request<{ service: any }>(`/api/cms/services/${encodeURIComponent(slug)}`),
  getPartners: () => request<{ partners: any[] }>('/api/cms/partners'),
  getTestimonials: () => request<{ testimonials: any[] }>('/api/cms/testimonials'),
  getFaqs: () => request<{ faqs: any[] }>('/api/cms/faqs'),
  getTeam: () => request<{ team: any[] }>('/api/cms/team'),
  getMilestones: () => request<{ milestones: any[] }>('/api/cms/milestones'),
  getAchievements: () => request<{ achievements: any[] }>('/api/cms/achievements'),
  getJobs: () => request<{ jobs: any[] }>('/api/cms/jobs'),
  getJob: (slug: string) => request<{ job: any }>(`/api/cms/jobs/${encodeURIComponent(slug)}`),
  getPage: (slug: string) => request<{ page: any }>(`/api/cms/pages/${encodeURIComponent(slug)}`),
  submitEnquiry: (body: any) => request<{ ok: boolean }>('/api/cms/enquiries', { method: 'POST', body: JSON.stringify(body) }),
  applyJob: (slug: string, body: any) => request<{ ok: boolean }>(`/api/cms/jobs/${encodeURIComponent(slug)}/apply`, { method: 'POST', body: JSON.stringify(body) }),
  applyTalentPool: (body: any) => request<{ ok: boolean }>('/api/cms/careers/talent-pool', { method: 'POST', body: JSON.stringify(body) }),
};

function cmsAdmin(path: string) { return `/api/admin/cms${path}`; }

export const cmsAdminApi = {
  getSettings: () => request<{ settings: any }>(cmsAdmin('/settings')),
  saveSettings: (body: any) => request<{ settings: any }>(cmsAdmin('/settings'), { method: 'PUT', body: JSON.stringify(body) }),
  list: (collection: string) => request<{ items: any[] }>(cmsAdmin(`/${collection}`)),
  get: (collection: string, id: string) => request<{ item: any }>(cmsAdmin(`/${collection}/${encodeURIComponent(id)}`)),
  create: (collection: string, body: any) => request<{ item: any }>(cmsAdmin(`/${collection}`), { method: 'POST', body: JSON.stringify(body) }),
  update: (collection: string, id: string, body: any) => request<{ item: any }>(cmsAdmin(`/${collection}/${encodeURIComponent(id)}`), { method: 'PUT', body: JSON.stringify(body) }),
  remove: (collection: string, id: string) => request<{ ok: boolean }>(cmsAdmin(`/${collection}/${encodeURIComponent(id)}`), { method: 'DELETE' }),
  listEnquiries: (status?: string) => request<{ items: any[] }>(cmsAdmin(`/enquiries${status ? `?status=${encodeURIComponent(status)}` : ''}`)),
  updateEnquiry: (id: string, body: any) => request<{ item: any }>(cmsAdmin(`/enquiries/${encodeURIComponent(id)}`), { method: 'PATCH', body: JSON.stringify(body) }),
  deleteEnquiry: (id: string) => request<{ ok: boolean }>(cmsAdmin(`/enquiries/${encodeURIComponent(id)}`), { method: 'DELETE' }),
  listApplications: (opts?: { status?: string; jobId?: string }) => {
    const qs = new URLSearchParams();
    if (opts?.status) qs.set('status', opts.status);
    if (opts?.jobId) qs.set('jobId', opts.jobId);
    const q = qs.toString();
    return request<{ items: any[] }>(cmsAdmin(`/applications${q ? `?${q}` : ''}`));
  },
  updateApplication: (id: string, body: any) => request<{ item: any }>(cmsAdmin(`/applications/${encodeURIComponent(id)}`), { method: 'PATCH', body: JSON.stringify(body) }),
  deleteApplication: (id: string) => request<{ ok: boolean }>(cmsAdmin(`/applications/${encodeURIComponent(id)}`), { method: 'DELETE' }),
  getAudit: (collection?: string) => request<{ items: any[] }>(cmsAdmin(`/audit${collection ? `?collection=${encodeURIComponent(collection)}` : ''}`)),
};

export const mediaApi = {
  config: () => request<{ configured: boolean; cloudName: string; accept: string }>('/api/admin/media/config'),
  sign: (body: any) => request<any>('/api/admin/media/sign', { method: 'POST', body: JSON.stringify(body) }),
  list: (opts?: { q?: string; kind?: string }) => {
    const qs = new URLSearchParams();
    if (opts?.q) qs.set('q', opts.q);
    if (opts?.kind) qs.set('kind', opts.kind);
    const q = qs.toString();
    return request<{ items: any[] }>(`/api/admin/media${q ? `?${q}` : ''}`);
  },
  create: (body: any) => request<{ asset: any }>('/api/admin/media', { method: 'POST', body: JSON.stringify(body) }),
  update: (id: string, body: any) => request<{ asset: any }>(`/api/admin/media/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(body) }),
  remove: (id: string) => request<{ ok: boolean }>(`/api/admin/media/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};

export const staffApi = {
  list: () => request<{ staff: any[] }>('/api/admin/staff'),
  create: (body: any) => request<{ user: any; temporaryPassword: string }>('/api/admin/staff', { method: 'POST', body: JSON.stringify(body) }),
  update: (id: string, body: any) => request<{ user: any }>(`/api/admin/staff/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(body) }),
};

export { request as apiRequest };
