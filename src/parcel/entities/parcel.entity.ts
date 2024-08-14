import { Customer } from 'src/customer/schemas/customer.entity';
import {
  Entity,
  Column,
  ObjectIdColumn,
  ObjectId,
  ManyToOne,
  OneToOne,
  JoinColumn,
} from 'typeorm';
import { ParcelOrder } from 'src/parcel-orders/entities/parcel-order.entity';

@Entity('parcels')
export class Parcel {
  @ObjectIdColumn()
  _id: ObjectId;

  @Column()
  weight: number;

  @Column()
  type: string;

  @Column()
  quantity: number;

  @ManyToOne(() => Customer, { eager: true })
  customer_id: Customer;

  @OneToOne(() => ParcelOrder, (ParcelOrder) => ParcelOrder._id)
  //   @JoinColumn({name:"parcel_id"})
  parcel_id: ParcelOrder;
}
