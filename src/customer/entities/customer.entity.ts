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

  @Column({ type: 'boolean', default: false })
  isTokenVerified?: boolean;

  @Column({ type: 'date', nullable: true })
  lastLogin: Date;


  @Column({ type: 'string', nullable: true })
  password?: string;

  @Column({ type: 'boolean', default: false })
  isDeleted?: boolean;

  @Column({ type: 'json', nullable: true })
  addresses: { title:string , lat_long:any; formatted_address:string   }[]; // Array of objects
}
