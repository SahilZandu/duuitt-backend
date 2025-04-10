import { Document } from "mongoose";
import {Prop,Schema, SchemaFactory} from "@nestjs/mongoose"
@Schema({collection:"admin",timestamps:true})
export class Admin extends Document {

    @Prop({type:String})
    email:string

    @Prop({type:Number})
    phone:number

    @Prop({type:String})
    password:string

}
export const  AdminSchema= SchemaFactory.createForClass(Admin)