import { Entity, Column, ObjectId, ObjectIdColumn, ManyToOne, OneToOne } from 'typeorm';
import { Customer } from 'src/customer/entities/customer.entity';
import { Parcel } from 'src/parcel/entities/parcel.entity';
import { Rider } from 'src/riders/entities/rider.entity';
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

  @OneToOne(() => Parcel)
  parcel_id:ObjectId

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

  @Column({ nullable: true })
  delivery_instruction: DeliveryInstruction;

  @Column({ default: 'pending' })
  status: string;
}
