import {Prop, Schema, SchemaFactory} from "@nestjs/mongoose"
import mongoose, { Document } from "mongoose"
@Schema({collection:"team-members",timestamps:true})


export class Team  extends Document{

    @Prop({type:mongoose.Types.ObjectId})
    vendor_id?:mongoose.Types.ObjectId

    @Prop({type:mongoose.Types.ObjectId})
    restaurant_id?:mongoose.Types.ObjectId
    
    @Prop({type:String})
     first_name:string

    @Prop({type:String})
    last_name:string

    @Prop({type:String})
    email:string

    @Prop({type:Number})
    phone:number

    @Prop({type:[String],enum:['admin','member']})
    roles:string[]
    
    @Prop(
        {type:[String],enum:['all','menu_management', 'store_online_offline', 'manage_team_members', 
    'payments', 'orders_management', 'orders_management', 'order_history', 'offers', 
    'business_profile_update', 'settings', 'product_management']
      }
     )
    permissions:string[]

}
export const TeamSchema = SchemaFactory.createForClass(Team);