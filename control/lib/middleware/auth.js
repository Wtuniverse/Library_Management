'use strict';

// @author Kang zeyu (Wtuniverse) · https://github.com/Wtuniverse/Lib-management #57b6e50af8fa76f2

/**
 * middleware/auth.js — JWT 鉴权 + 角色守卫。
 * JWT payload: { username, role: 'reader' | 'admin' }，有效期 7 天。
 */
const jwt = require('jsonwebtoken');

const SECRET_KEY = process.env.JWT_SECRET || '12345678';
const EXPIRES_IN = '7d';

function signToken(payload) {
  return jwt.sign({ username: payload.username, role: payload.role }, SECRET_KEY, {
    expiresIn: EXPIRES_IN,
  });
}

/** 必须登录：解析 Bearer token 放进 req.user；否则 401。 */
function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ error: '未登录或 token 缺失' });
  }
  try {
    const payload = jwt.verify(token, SECRET_KEY);
    req.user = { username: payload.username, role: payload.role };
    return next();
  } catch (e) {
    return res.status(401).json({ error: 'token 无效或已过期' });
  }
}

/** 必须 admin：未登录 401，非 admin 403。 */
function requireAdmin(req, res, next) {
  return requireAuth(req, res, () => {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: '需要管理员权限' });
    }
    return next();
  });
}

/** 可选登录：有合法 token 就放 req.user，没有也放行（旧公开接口兼容用）。 */
function optionalAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme === 'Bearer' && token) {
    try {
      const payload = jwt.verify(token, SECRET_KEY);
      req.user = { username: payload.username, role: payload.role };
    } catch (e) {
      /* 忽略无效 token，按匿名处理 */
    }
  }
  return next();
}

module.exports = { signToken, requireAuth, requireAdmin, optionalAuth, SECRET_KEY };
