import { Entity, Column, ObjectIdColumn } from 'typeorm';
import { ObjectId } from 'mongodb';
export class Parcel {
    @ObjectIdColumn()
    id: ObjectId;
  
    @Column({ type: 'number' })
    weight: number;
  
    @Column({ type: 'string' })
    type: string;
  
    @Column({type:"number"})
       customer:number    
}
