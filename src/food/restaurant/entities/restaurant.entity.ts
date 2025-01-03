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
          "all_days": {"is_edit_delete":false,"outlet_status":false,"timings":[]},  // Default empty array for all_days
          "specified": {    // Default empty object for specified days
              0: {"is_edit_delete":false,"outlet_status":true,"timings":[]},
              1: {"is_edit_delete":false,"outlet_status":true,"timings":[]},
              2: {"is_edit_delete":false,"outlet_status":true,"timings":[]},
              3: {"is_edit_delete":false,"outlet_status":true,"timings":[]},
              4: {"is_edit_delete":false,"outlet_status":true,"timings":[]},
              5: {"is_edit_delete":false,"outlet_status":true,"timings":[]},
              6: {"is_edit_delete":false,"outlet_status":true,"timings":[]}
          }
      }),
      })
      timings?: {
        is_all_day: boolean,
        "all_days"?:  {"is_edit_delete":boolean,"outlet_status":boolean,"timings":{ open_times: string; close_time: string }[]},
        "specified"?: {
            0?: {"is_edit_delete":boolean,"outlet_status":boolean,"timings":{ open_times: string; close_time: string }[]}; // Sunday
            1?: {"is_edit_delete":boolean,"outlet_status":boolean,"timings":{ open_times: string; close_time: string }[]}; // Monday
            2?: {"is_edit_delete":boolean,"outlet_status":boolean,"timings":{ open_times: string; close_time: string }[]}; // Tuesday
            3?: {"is_edit_delete":boolean,"outlet_status":boolean,"timings":{ open_times: string; close_time: string }[]}; // Wednesday
            4?: {"is_edit_delete":boolean,"outlet_status":boolean,"timings":{ open_times: string; close_time: string }[]}; // Thursday
            5?: {"is_edit_delete":boolean,"outlet_status":boolean,"timings":{ open_times: string; close_time: string }[]}; // Friday
            6?: {"is_edit_delete":boolean,"outlet_status":boolean,"timings":{ open_times: string; close_time: string }[]}; // Saturday
        }
    };
    
    

}
export const RestaurantSchema = SchemaFactory.createForClass(Restaurant);