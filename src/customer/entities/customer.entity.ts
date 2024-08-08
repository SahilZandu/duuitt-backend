// src/customer/entities/customer.entity.ts
import { Entity, Column, ObjectIdColumn } from 'typeorm';
import { ObjectId } from 'mongodb';

@Entity('customers')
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

  @Column({ type: 'date', nullable: true })
  lastLogin: Date;

  @Column({ type: 'string', nullable: true })
  password?: string;

  @Column({ type: 'boolean', default: false })
  isDeleted?: boolean;

  @Column({ type: 'number', default: false })
  noOfTries: number;

  @Column({ type: 'json', nullable: true })
  addresses: { street: string; city: string; zip: string }[]; // Array of objects

  @Column({ type: 'date', nullable: true })
  createdAt: Date;

  @Column({ type: 'date', nullable: true })
  updatedAt: Date;
}
