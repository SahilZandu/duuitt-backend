// import { createCipheriv, createDecipheriv, randomBytes } from 'crypto';
// import * as dotenv from 'dotenv';

// dotenv.config();

// const ENCRYPTION_KEY = Buffer.from(process.env.ENCRYPTION_KEY, 'hex'); // Ensure it's a 32-byte buffer
// const IV_LENGTH = 16; // For AES, this is always 16

// export function encryptToken(token: string): string {
//   const iv = randomBytes(IV_LENGTH);
//   const cipher = createCipheriv('aes-256-cbc', ENCRYPTION_KEY, iv);
//   let encrypted = cipher.update(token);

//   encrypted = Buffer.concat([encrypted, cipher.final()]);

//   return iv.toString('hex') + ':' + encrypted.toString('hex');
// }

// export function decryptToken(encryptedToken: string): string {
//   if (!encryptedToken) {
//     throw new Error('Invalid token');
//   }
//   const textParts = encryptedToken.split(':');
//   const iv = Buffer.from(textParts.shift(), 'hex');
//   const encryptedText = Buffer.from(textParts.join(':'), 'hex');
//   const decipher = createDecipheriv('aes-256-cbc', ENCRYPTION_KEY, iv);
//   let decrypted = decipher.update(encryptedText);

//   decrypted = Buffer.concat([decrypted, decipher.final()]);

//   return decrypted.toString();
// }

import { createCipheriv, createDecipheriv, randomBytes } from 'crypto';
import * as dotenv from 'dotenv';

dotenv.config();

if (!process.env.ENCRYPTION_KEY) {
  throw new Error('ENCRYPTION_KEY is missing in environment variables!');
}

const ENCRYPTION_KEY = Buffer.from(process.env.ENCRYPTION_KEY, 'hex');

if (ENCRYPTION_KEY.length !== 32) {
  throw new Error('ENCRYPTION_KEY must be a 32-byte hex string');
}

const IV_LENGTH = 16; // For AES, this is always 16

export function encryptToken(token: string): string {
  if (!token) throw new Error('Cannot encrypt empty token');

  const iv = randomBytes(IV_LENGTH);
  const cipher = createCipheriv('aes-256-cbc', ENCRYPTION_KEY, iv);

  let encrypted = cipher.update(token, 'utf8');
  encrypted = Buffer.concat([encrypted, cipher.final()]);

  return iv.toString('hex') + ':' + encrypted.toString('hex');
}

export function decryptToken(encryptedToken: string): string {
  if (!encryptedToken) throw new Error('Cannot decrypt empty token');

  const textParts = encryptedToken.split(':');
  if (textParts.length !== 2) throw new Error('Invalid encrypted token format');

  const iv = Buffer.from(textParts[0], 'hex');
  const encryptedText = Buffer.from(textParts[1], 'hex');

  const decipher = createDecipheriv('aes-256-cbc', ENCRYPTION_KEY, iv);
  let decrypted = decipher.update(encryptedText);
  decrypted = Buffer.concat([decrypted, decipher.final()]);

  return decrypted.toString('utf8');
}
