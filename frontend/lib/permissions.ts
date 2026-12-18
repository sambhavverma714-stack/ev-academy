export const STAFF_ROLES = ['admin', 'editor', 'hr', 'support'] as const;
export type StaffRole = (typeof STAFF_ROLES)[number];

const ROLE_PERMISSIONS: Record<string, string[]> = {
  admin: ['*'],
  editor: [
    'pages.manage',
    'services.manage',
    'blog.manage',
    'faqs.manage',
    'partners.manage',
    'testimonials.manage',
    'media.manage',
    'settings.read',
  ],
  hr: ['careers.manage', 'media.manage'],
  support: ['enquiries.manage'],
};

export function isStaffRole(role?: string | null): boolean {
  return !!role && (STAFF_ROLES as readonly string[]).includes(role);
}

export function hasPermission(role: string | undefined | null, permission: string): boolean {
  if (!role) return false;
  const perms = ROLE_PERMISSIONS[role] || [];
  return perms.includes('*') || perms.includes(permission);
}
