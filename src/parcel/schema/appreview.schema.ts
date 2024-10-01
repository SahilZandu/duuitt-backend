import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
@Schema({collection:"appreviews",timestamps:true})
export class AppReviewSchema{
  
   @Prop({type:String})
   user_id:string

   @Prop({type:String})
   type:string

   @Prop({type:String})
   feedback:string
}