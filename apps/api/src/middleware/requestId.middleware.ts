 import type { Request, Response, NextFunction } from 'express';
import { v4 as uuidv4 } from 'uuid';

// Attaches a unique ID to every request
// This ID is returned in every API response so you can trace any bug
export function requestId(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const id = uuidv4();
  req.headers['x-request-id'] = id;
  res.setHeader('x-request-id', id);
  next();
}
