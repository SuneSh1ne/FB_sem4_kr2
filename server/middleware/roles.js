const ROLES = {
  GUEST: 'guest',
  USER: 'user',
  SELLER: 'seller',
  ADMIN: 'admin'
};

function roleMiddleware(allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Не авторизован' });
    }

    const userRole = req.user.role;
    
    if (!userRole) {
      return res.status(403).json({ error: 'Роль не определена' });
    }

    if (!allowedRoles.includes(userRole)) {
      return res.status(403).json({ 
        error: 'Доступ запрещен. Требуется роль: ' + allowedRoles.join(' или ') 
      });
    }

    next();
  };
}

function canManageUserMiddleware(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Не авторизован' });
  }

  const userRole = req.user.role;
  const targetUserId = req.params.id;

  if (userRole === ROLES.ADMIN) {
    return next();
  }

  if (userRole === ROLES.USER && req.user.sub === targetUserId) {
    return next();
  }

  return res.status(403).json({ error: 'Нет прав для управления этим пользователем' });
}

module.exports = {
  ROLES,
  roleMiddleware,
  canManageUserMiddleware
};