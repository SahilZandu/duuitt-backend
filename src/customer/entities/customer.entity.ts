// src/customer/entities/customer.entity.ts
import { Entity, Column, ObjectIdColumn } from 'typeorm';
import { ObjectId } from 'mongodb';

@Entity()
export class Customer {
  @ObjectIdColumn()
  _id: ObjectId;

  @Column({ type: 'string', nullable: true })
  phone: string;

  @Column({ type: 'number', nullable: true })
  otp: number;

  @Column({ type: 'string', nullable: true })
  email: string;

  @Column({ type: 'date', nullable: true })
  otpExpiresAt: Date;

  @Column({ type: 'string', nullable: true })
  token: string;

  @Column({ type: 'date', nullable: true })
  lastLogin: Date;

  @Column({ type: 'string', nullable: true })
  orderId: string;

  @Column({ type: 'boolean', nullable: true })
  requestNewPasswordChange?: boolean;

  @Column({ type: 'string', nullable: true })
  password?: string;

  @Column({ type: 'boolean', nullable: true })
  isLoggedIn?: boolean;

  @Column({ type: 'boolean', default: false })
  isDeleted?: boolean;
}
