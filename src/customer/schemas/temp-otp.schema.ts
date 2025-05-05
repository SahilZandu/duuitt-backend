import { Schema, Document } from 'mongoose';

export interface TempOtp extends Document {
  phone?: string; // Store phone number as string to handle international formats
  email?: string;
  otp: number; // OTP value
  otpExpiresAt: Date; // Expiration time for OTP
  password?: string; // Store password temporarily (optional, only if needed)
}

export const TempOtpSchema = new Schema<TempOtp>({
  phone: { type: String, required: false }, // optional field for phone number
  email: { type: String, required: false }, // optional field for email
  otp: { type: Number, required: true }, // OTP field
  otpExpiresAt: { type: Date, required: true }, // expiration time for OTP
  password: { type: String, required: false }, // optional field for password (only if needed)
}, { timestamps: true }); // Adds createdAt and updatedAt automatically
