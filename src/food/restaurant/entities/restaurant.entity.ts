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
    assets:string[]

    @Prop({type:String})
    banner:string

    @Prop({
        type: Object,
        default: () => ({
          "is_all_day": false,  // Default value for is_all_day
          "all_days": [],  // Default empty array for all_days
          "specified": {    // Default empty object for specified days
              0: [],
              1: [],
              2: [],
              3: [],
              4: [],
              5: [],
              6: []
          }
      }),
      })
      timings: {
        "is_all_day": boolean;  // Flag indicating if the schedule is for all days or specific days
        "all_days": { open_times: string, close_time: string }[];  // Time slots for all days
        "specified": {
          0: { open_times: string; close_time: string }[]; // Sunday
          1: { open_times: string; close_time: string }[]; // Monday
          2: { open_times: string; close_time: string }[]; // Tuesday
          3: { open_times: string; close_time: string }[]; // Wednesday
          4: { open_times: string; close_time: string }[]; // Thursday
          5: { open_times: string; close_time: string }[]; // Friday
          6: { open_times: string; close_time: string }[]; // Saturday
      },
   
      };
    
    

}
export const RestaurantSchema = SchemaFactory.createForClass(Restaurant);