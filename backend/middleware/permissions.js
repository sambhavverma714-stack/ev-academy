const ROLE_PERMISSIONS = {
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

const STAFF_ROLES = ['admin', 'editor', 'hr', 'support'];

function permissionsForRole(role) {
  return ROLE_PERMISSIONS[role] || [];
}

function hasPermission(role, permission) {
  const perms = permissionsForRole(role);
  return perms.includes('*') || perms.includes(permission);
}

function requirePermission(permission) {
  return (req, res, next) => {
    const role = req.user && req.user.role;
    if (!role) return res.status(401).json({ error: 'Please log in to continue' });
    if (!hasPermission(role, permission)) {
      return res.status(403).json({ error: 'You do not have permission to do this.' });
    }
    next();
  };
}

function requireAnyPermission(permissions) {
  return (req, res, next) => {
    const role = req.user && req.user.role;
    if (!role) return res.status(401).json({ error: 'Please log in to continue' });
    if (!permissions.some((p) => hasPermission(role, p))) {
      return res.status(403).json({ error: 'You do not have permission to do this.' });
    }
    next();
  };
}

function requireStaff(req, res, next) {
  const role = req.user && req.user.role;
  if (!role || !STAFF_ROLES.includes(role)) {
    return res.status(403).json({ error: 'Admins only' });
  }
  next();
}

module.exports = { ROLE_PERMISSIONS, STAFF_ROLES, permissionsForRole, hasPermission, requirePermission, requireAnyPermission, requireStaff };
