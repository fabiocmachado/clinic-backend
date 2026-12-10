import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

interface AuthenticatedRequest extends Request {
  user?: any;
}

export function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET is not set");
  }
  return secret;
}

// Returns the token payload, or null when it is missing, invalid or expired.
export function verifyToken(req: Request): string | jwt.JwtPayload | null {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) return null;
  try {
    return jwt.verify(token, getJwtSecret(), { algorithms: ["HS256"] });
  } catch {
    return null;
  }
}

export const authenticateJWT = (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  if (!req.headers.authorization?.split(" ")[1]) {
    return res.sendStatus(401);
  }

  const user = verifyToken(req);
  if (!user) {
    return res.sendStatus(403);
  }
  req.user = user;
  next();
};
