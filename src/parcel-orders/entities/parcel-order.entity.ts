import {
  Entity,
  Column,
  ObjectId,
  ObjectIdColumn,
  ManyToOne,
  OneToOne,
} from 'typeorm';
import { isEnum, IsEnum, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { Customer } from 'src/customer/schemas/customer.entity';
import { Parcel } from 'src/parcel/entities/parcel.entity';
import { Rider } from 'src/riders/schemas/rider.entity';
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

  @OneToOne(() => Parcel)
  parcel_id: ObjectId;

  @ManyToOne(() => Rider)
  rider_id: ObjectId;

  @Column()
  sender_primary_address: string;

  @Column()
  sender_secondary_address: string;

  @Column()
  receiver_primary_address: string;

  @Column()
  receiver_secondary_address: string;

  @Column({ nullable: true })
  order_cancel_by: string;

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
