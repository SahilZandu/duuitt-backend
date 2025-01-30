import mongoose, { Document } from "mongoose";
import {Prop,Schema,SchemaFactory} from "@nestjs/mongoose"

@Schema({collection:"dish-category",timestamps:true})
export class DishCategory {

  // @Prop({type:mongoose.Types.ObjectId})
  // restaurant_id:mongoose.Types.ObjectId

  @Prop({type:String})
  name:string

  @Prop({type:Number})
  position:number

  @Prop({type:Boolean})
  status:boolean

  @Prop({type:String})
  image:string

  @Prop({type:String})
  description:string
  
  @Prop({type:String})
  cuisine:string

  @Prop({ type: Date, default: Date.now })
  createdAt: Date;

  @Prop({ type: Date, default: Date.now })
  updatedAt: Date;

}

export const DishCategorySchema = SchemaFactory.createForClass(DishCategory);
