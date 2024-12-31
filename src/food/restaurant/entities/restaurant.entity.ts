import mongoose,{ Document } from "mongoose";
import {Prop, Schema, SchemaFactory} from "@nestjs/mongoose"
import { GlobalValidation } from "src/common/validations/validations";
import { IsNotEmpty,IsOptional,Validate} from "class-validator";
@Schema({"collection":"restaurants",timestamps:true})
 export class Restaurant extends Document {

    @Prop({ type: mongoose.Schema.Types.ObjectId })
    vendor_id?: mongoose.Schema.Types.ObjectId;
    
    @Prop({type:String,required:true})
    name:string  

    @IsNotEmpty()
    @Prop({type:String,required:true})
    about:string

    @IsNotEmpty()
    @Prop({type:String,required:true})
    address:string

    @IsNotEmpty()
    @Prop({type:Number,required:true})
    phone:number

    @IsNotEmpty()
    @Prop({type:String,required:true})
    email:string

    @IsNotEmpty()
    @Prop({type:String})
    date_of_founding:string

    @IsNotEmpty()
    @Prop({type:String,required:true,enum:['veg','non-veg']})
    veg_non_veg:string

    @IsNotEmpty()
    @Prop({type:Number})
    minimum_order_value:number

    @Prop({type:Boolean,default:true})
    is_online:boolean

    @IsNotEmpty()
    @Validate(GlobalValidation,['IsTimeString'],{"message":"Time format should be mi:ss"})
    minimum_order_preparation_time:string


    @Prop({type:[String]})
    images:string[]

    @Prop({type:String})
    banner:string

    @Prop({
        type: Object,
      })
      timings: {
        is_all_day: boolean;  // Flag indicating if the schedule is for all days or specific days
        all_days: { from: string, to: string }[];  // Time slots for all days
        specified: {
          monday: { from: string, to: string }[];
          tuesday: { from: string, to: string }[];
          wednesday: { from: string, to: string }[];
          thursday: { from: string, to: string }[];
          friday: { from: string, to: string }[];
          saturday: { from: string, to: string }[];
          sunday: { from: string, to: string }[];
        };  // Specific time slots for each day
      };
    
    

}
export const RestaurantSchema = SchemaFactory.createForClass(Restaurant);