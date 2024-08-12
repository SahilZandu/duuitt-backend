import { Customer } from 'src/customer/entities/customer.entity';
import { Entity, Column, ObjectIdColumn, ObjectId, ManyToOne } from 'typeorm';


@Entity()
export class Parcel {
    @ObjectIdColumn()
    id: ObjectId;

    @Column({ type: 'number' })
    weight: number;

    @Column({ type: 'string' })
    type: string;

    @Column({ type:'number'})
    quantity:number

    @ManyToOne(() => Customer, { eager: true })
    customer_id: Customer;
}
