import { Entity, Column, ObjectIdColumn, ObjectId } from 'typeorm';

@Entity()
export class Rider {
  @ObjectIdColumn()
  _id: ObjectId;

  @Column()
  phone: string;

  @Column({ type: 'string', nullable: true })
  email?: string;

  @Column({ type: 'string', nullable: true })
  password?: string;

  @Column({ type: 'number' })
  otp?: number;

  @Column({ type: 'date', nullable: true })
  otpExpiresAt: Date;

  @Column({ type: 'string', nullable: true })
  firstName?: string;

  @Column({ type: 'string', nullable: true })
  lastName?: string;

  @Column({ type: 'date', nullable: true })
  birthDate?: Date;

  @Column({ type: 'string', nullable: true })
  token?: string;

  @Column({ type: 'date', nullable: true })
  lastLogin: Date;
}
