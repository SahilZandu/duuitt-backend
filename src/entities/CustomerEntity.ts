import { Entity, ObjectIdColumn, Column } from "typeorm"

@Entity("customers")
 export class CustomerEntity{
    @ObjectIdColumn() // Designates this field as the primary key
    _id: string;
  
    @Column()
    phone:number;
 }