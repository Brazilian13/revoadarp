import jwt from 'jsonwebtoken';

import { loadEnv } from '../config/env.js';

type Payload = {
  sub: string;
  isAdmin: boolean;
  isStaff: boolean;
};

const env = loadEnv();
const EXPIRATION = '12h';

export function generateAccessToken(payload: Payload) {
  return jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: EXPIRATION,
  });
}

export function verifyToken(token: string): Payload {
  return jwt.verify(token, env.JWT_SECRET) as Payload;
}
