import { BadRequestException } from '@nestjs/common';
import { createCipheriv, createDecipheriv, randomBytes, scrypt } from 'crypto';
import { promisify } from 'util';

// Encrypting a password
export const encryptPassword = async (password: string): Promise<string> => {
  try {
    // Generate a random salt and initialization vector (IV)
    const salt = randomBytes(16).toString('hex'); // Salt for key derivation
    const iv = randomBytes(16); // IV for AES encryption
    // Derive key from password and salt
    const key = (await promisify(scrypt)(process.env.ENCRYPTION_KEY, salt, 32)) as Buffer;
    // Encrypt the password
    const cipher = createCipheriv('aes-256-cbc', key, iv);
    const encrypted = Buffer.concat([
      cipher.update(password, 'utf8'),
      cipher.final(),
    ]).toString('hex');
    // Return salt, IV, and encrypted data
    return `${salt}:${iv.toString('hex')}:${encrypted}`;
  } catch (error) {
    console.error('Encryption error:', error);
    throw error;
  }
};

// Decrypting a password
export const decryptPassword = async (
  encryptedData: string,
  password: string,
): Promise<string> => {
  try {
    // Extract salt, IV, and encrypted data from the input string

    const [salt, ivHex, encryptedHex] = encryptedData.split(':');
    const iv = Buffer.from(ivHex, 'hex');
    const encrypted = Buffer.from(encryptedHex, 'hex');
    
    // Derive key from password and salt
    const key = (await promisify(scrypt)(process.env.ENCRYPTION_KEY, salt, 32)) as Buffer;
    
    // Decrypt the password
    const decipher = createDecipheriv('aes-256-cbc', key, iv);
    const decrypted = Buffer.concat([
      decipher.update(encrypted),
      decipher.final(),
    ]).toString('utf8');

    return decrypted;
  } catch (error) {
      throw error
    //throw new BadRequestException('Provided password is not correct');
  }
};
