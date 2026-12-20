import bcrypt from 'bcryptjs';

const ROUNDS = 10;

export async function hashPassword(password: string) {
  return bcrypt.hash(password, ROUNDS);
}

export async function comparePassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}
