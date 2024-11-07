import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema({collection:"tests",timestamps:true})
 export class Test extends Document{
  

   @Prop({type:String})
   feedback:string
}
export const TestSchema = SchemaFactory.createForClass(Test);