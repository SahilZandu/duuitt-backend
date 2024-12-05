import mongoose, { Document } from "mongoose";
import {Prop,Schema,SchemaFactory} from "@nestjs/mongoose"

@Schema({collection:"menu-groups",timestamps:true})
export class MenuGroup {

  @Prop({type:mongoose.Schema.Types.ObjectId})
  restaurant_id:mongoose.Schema.Types.ObjectId

  @Prop({type:String})
  name:string

  @Prop({type:Number})
  position:number

  @Prop({type:String,enum:['active','inactive']})
  status:string
  
  @Prop({ type: Date, default: Date.now })
  createdAt: Date;

  @Prop({ type: Date, default: Date.now })
  updatedAt: Date;

}

export const MenuGroupSchema = SchemaFactory.createForClass(MenuGroup);
