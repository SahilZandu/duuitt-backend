import { Customer } from 'src/customer/entities/customer.entity';
import { Entity, Column, ObjectIdColumn, ObjectId, ManyToOne } from 'typeorm';


@Entity('parcels')
export class Parcel {
    @ObjectIdColumn()
    id: ObjectId;

    @Column()
    weight: number;

    @Column()
    type: string;

    @Column()
    quantity:number

    @ManyToOne(() => Customer, { eager: true })
    customer_id: Customer;
}
