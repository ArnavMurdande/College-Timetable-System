// File: server/middleware/authMiddleware.js

import jwt from 'jsonwebtoken';
import pkg from '@prisma/client';
const { PrismaClient } = pkg;

const prisma = new PrismaClient();
const JWT_SECRET = process.env.JWT_SECRET || 'YOUR_REALLY_SECRET_KEY_CHANGE_ME';

export const protect = async (req, res, next) => {
  console.log(`[Protect Middleware] Incoming request for: ${req.method} ${req.originalUrl}`);
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      token = req.headers.authorization.split(' ')[1];

      const decoded = jwt.verify(token, JWT_SECRET);

      if (typeof decoded.userId !== 'number' || !decoded.email || !decoded.role) {
        return res.status(401).json({ message: 'Not authorized, token payload invalid' });
      }

      // Fetch user from DB including the new institutionId
      const userExists = await prisma.user.findUnique({
        where: { id: decoded.userId },
        select: {
          id: true,
          email: true,
          role: true,
          isPending: true,
          institutionId: true // <-- IMPORTANT: Fetch institutionId
        }
      });

      if (!userExists) {
        return res.status(401).json({ message: 'Not authorized, user not found' });
      }

      // Attach the full user object to the request for use in next functions
      req.user = userExists;

      console.log('[Protect Middleware] Authorization successful, calling next().');
      next();

    } catch (error) {
      console.error('[Protect Middleware] Token verification failed:', error.name, error.message);
      if (error.name === 'TokenExpiredError') {
        return res.status(401).json({ message: 'Not authorized, token expired' });
      }
      if (error.name === 'JsonWebTokenError') {
        return res.status(401).json({ message: 'Not authorized, token malformed' });
      }
      return res.status(401).json({ message: 'Not authorized, token failed' });
    }
  }

  if (!token) {
    console.log('[Protect Middleware] No token found in Authorization header.');
    return res.status(401).json({ message: 'Not authorized, no token' });
  }
};

export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !req.user.role) {
        return res.status(401).json({ message: 'Not authorized (user data missing)' });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ message: `Forbidden: Your role (${req.user.role}) is not authorized to access this resource` });
    }

    next();
  };
};

// Role-specific middleware exports
export const admin = authorize('Admin', 'MASTER_ADMIN');
export const masterAdmin = authorize('MASTER_ADMIN');
export const faculty = authorize('Faculty', 'Admin', 'MASTER_ADMIN');
