import { User } from '../../infrastructure/database/models/index.js';
import { readAuthCookie, verifyToken } from '../../infrastructure/auth/auth.js';

export async function requireAuth(req, res, next) {
  try {
    const token = readAuthCookie(req);
    if (!token) {
      return res.status(401).json({ message: 'Not authenticated' });
    }

    const payload = verifyToken(token);
    const user = await User.findById(payload.sub);

    if (!user) {
      return res.status(401).json({ message: 'Account no longer exists' });
    }
    if (user.status === 'suspended') {
      return res.status(403).json({ message: 'This account is suspended' });
    }
    if (user.status === 'pending') {
      return res
        .status(403)
        .json({ message: 'This account is awaiting verification by the school office' });
    }

    req.user = user;
    next();
  } catch {
    return res.status(401).json({ message: 'Invalid or expired session' });
  }
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Not authenticated' });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'You do not have access to this resource' });
    }
    next();
  };
}
