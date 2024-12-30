import mongoose,{ Document } from "mongoose";
import {Prop, Schema, SchemaFactory} from "@nestjs/mongoose"
import { GlobalValidation } from "src/common/validations/validations";
import { IsNotEmpty,Validate} from "class-validator";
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
    

}
export const RestaurantSchema = SchemaFactory.createForClass(Restaurant);