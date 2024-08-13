import { Entity, Column, ObjectId, ObjectIdColumn, ManyToOne } from 'typeorm';
import { Customer } from 'src/customer/entities/customer.entity';
import { Parcel } from 'src/parcel/entities/parcel.entity';

interface DeliveryInstruction {
  avoid_calling: boolean;
  dont_ring_bell: boolean;
  leave_at_door: boolean;
  leave_at_guard: boolean;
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
  delivery_instruction: DeliveryInstruction;

  @Column({ default: 'pending' })
  status: string;
}
