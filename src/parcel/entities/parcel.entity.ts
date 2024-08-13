import { Customer } from 'src/customer/entities/customer.entity';
import { Entity, Column, ObjectIdColumn, ObjectId, ManyToOne,OneToOne } from 'typeorm';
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
    quantity:number

    @ManyToOne(() => Customer, { eager: true })
    customer_id: Customer;

    @OneToOne(()=>ParcelOrder,ParcelOrder => ParcelOrder.parcel_id)
    parcel_id:ParcelOrder
}
