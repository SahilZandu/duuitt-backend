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
          "all_days": {"outlet_status":false,"timings":[{"days_of_week":0,"is_edit_delete":true}]},  // Default empty array for all_days
          "specified": {    // Default empty object for specified days
             
              1: {"outlet_status":true,"timings":[{"days_of_week":1,"is_edit_delete":true}]},
              2: {"outlet_status":true,"timings":[{"days_of_week":2,"is_edit_delete":true}]},
              3: {"outlet_status":true,"timings":[{"days_of_week":3,"is_edit_delete":true}]},
              4: {"outlet_status":true,"timings":[{"days_of_week":4,"is_edit_delete":true}]},
              5: {"outlet_status":true,"timings":[{"days_of_week":5,"is_edit_delete":true}]},
              6: {"outlet_status":true,"timings":[{"days_of_week":6,"is_edit_delete":true}]},
              7: {"outlet_status":true,"timings":[{"days_of_week":7,"is_edit_delete":true}]}
          }
      }),
      })

      timings?: {
        is_all_day: boolean,
        "all_days"?: {"outlet_status":boolean,"timings":{"is_edit_delete":boolean, open_times: string; close_time: string }[]},
        "specified"?: {

            1?: {"outlet_status":boolean,"timings":{"days_of_week":number,"is_edit_delete":boolean, open_times: string; close_time: string }[]}; // Monday
            2?: {"outlet_status":boolean,"timings":{"days_of_week":number,"is_edit_delete":boolean, open_times: string; close_time: string }[]}; // Tuesday
            3?: {"outlet_status":boolean,"timings":{"days_of_week":number,"is_edit_delete":boolean, open_times: string; close_time: string }[]}; // Wednesday
            4?: {"outlet_status":boolean,"timings":{"days_of_week":number,"is_edit_delete":boolean, open_times: string; close_time: string }[]}; // Thursday
            5?: {"outlet_status":boolean,"timings":{"days_of_week":number,"is_edit_delete":boolean, open_times: string; close_time: string }[]}; // Friday
            6?: {"outlet_status":boolean,"timings":{"days_of_week":number,"is_edit_delete":boolean, open_times: string; close_time: string }[]}; // Saturday
            7?: {"outlet_status":boolean,"timings":{"days_of_week":number,"is_edit_delete":boolean, open_times: string; close_time: string }[]}; // Sunday
        }
    };
    
    @Prop({ default: null })
    deletedAt: Date | null; // Track soft deletion
  

}
export const RestaurantSchema = SchemaFactory.createForClass(Restaurant);