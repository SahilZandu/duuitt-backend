import { Entity, Column, ObjectId, ObjectIdColumn, ManyToOne } from 'typeorm';
import { isEnum, IsEnum, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { Customer } from 'src/customer/entities/customer.entity';
import { Parcel } from 'src/parcel/entities/parcel.entity';

enum DeliveryInstructionType {
  AVOID_CALLING = 'avoid_calling',
  DONT_RING_BELL = 'dont_ring_bell',
  LEAVE_AT_DOOR = 'leave_at_door',
  LEAVE_AT_GUARD = 'leave_at_guard',
}

enum StatusType {
  PENDING = 'pending',
  ACCEPTED = 'accepted',
  REJECTED = 'rejected',
  DELIVERED = 'delivered',
}

class DeliveryInstruction {
  @IsEnum(DeliveryInstructionType)
  avoid_calling: boolean;

  @IsEnum(DeliveryInstructionType)
  dont_ring_bell: boolean;

  @IsEnum(DeliveryInstructionType)
  leave_at_door: boolean;

  @IsEnum(DeliveryInstructionType)
  leave_at_guard: boolean;
}

class Status {
  @IsEnum(StatusType)
  pending: boolean;

  @IsEnum(StatusType)
  accepted: boolean;

  @IsEnum(StatusType)
  rejected: boolean;

  @IsEnum(StatusType)
  delivered: boolean;
}

@Entity('parcel-orders')
export class ParcelOrder {
  @ObjectIdColumn()
  _id: ObjectId;

  @ManyToOne(() => Customer)
  customer_id: ObjectId;

  @ManyToOne(() => Parcel)
  parcel_id: ObjectId;

  @ManyToOne(() => Parcel)
  rider_id: ObjectId;

  @Column({ type: 'json' })
  sender_primary_address: any;

  @Column({ type: 'json' })
  sender_secondary_address: any;

  @Column({ type: 'json' })
  receiver_primary_address: any;

  @Column({ type: 'json' })
  receiver_secondary_address: any;

  @Column({ nullable: true })
  order_cancel_by: string;

  @Column({ nullable: true })
  order_cancel_by_id: string;

  @Column({ nullable: true })
  reason_of_cancellation: string;

  @Column({ type: 'json', nullable: true })
  @ValidateNested()
  @Type(() => DeliveryInstruction)
  delivery_instruction: DeliveryInstruction;

  @Column()
  @ValidateNested()
  @Type(() => Status)
  status: Status;
}
