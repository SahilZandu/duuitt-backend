import { Entity, Column, ObjectId, ObjectIdColumn, ManyToOne } from 'typeorm';
import { Customer } from 'src/customer/entities/customer.entity';
import { Parcel } from 'src/parcel/entities/parcel.entity';
@Entity('parcel-orders')
export class ParcelOrder {
 @ObjectIdColumn()
 _id:ObjectId  
 
 @ManyToOne(()=>Customer)
 customer_id:ObjectId
   
 @ManyToOne(()=>Parcel)
 parcel_id:ObjectId 

  @ManyToOne(() => Parcel)
  rider_id: ObjectId;

  @Column({ type: 'json' })
  sender_primary_adress: any;

  @Column({ type: 'json' })
  sendor_secondary_address: any;

  @Column({ type: 'json' })
  receiver_primary_address: any;

  @Column({ type: 'json' })
  receiver_secondary_address: any;

<<<<<<< HEAD
  @Column({ type: 'date' })
  created_at: Date;

  @Column({ type: 'string' })
  status: 'string';
=======
 @Column({nullable:true})
 order_cancel_by:string

 @Column({nullable:true})
 order_cancel_by_id:string

 @Column({nullable:true})
 reason_of_cancellation:string
 
>>>>>>> 7c6aadb63de1edb66360d41226fef350f7cd3f54
}
