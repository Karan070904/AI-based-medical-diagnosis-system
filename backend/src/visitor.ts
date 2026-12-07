// There are no accounts. A random, HttpOnly cookie ties saved predictions to one browser.
import { createHash, randomBytes } from 'node:crypto';
import type { Request, Response } from 'express';

const COOKIE = 'visitor';
const ONE_YEAR = 365 * 24 * 60 * 60 * 1000;
const hash = (token: string) => createHash('sha256').update(token).digest('hex');

function token(req: Request): string | undefined {
  const match = req.headers.cookie?.match(/(?:^|;\s*)visitor=([a-f0-9]{64})(?:;|$)/);
  return match?.[1];
}

/** The owner key for this browser, or undefined if it has never saved anything. */
export const currentOwner = (req: Request) => {
  const value = token(req);
  return value && hash(value);
};

/** As above, but issues the cookie on the first save. Only the hash is stored. */
export function ensureOwner(req: Request, res: Response): string {
  const value = token(req) ?? randomBytes(32).toString('hex');
  res.cookie(COOKIE, value, {
    httpOnly: true,
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production',
    maxAge: ONE_YEAR,
    path: '/',
  });
  return hash(value);
}
