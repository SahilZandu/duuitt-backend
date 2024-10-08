import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
@Schema({ collection: 'vendors', timestamps: true })
export class Vendor  extends Document{
    @Prop({ type: Number, required: false })
    phone: number;
  
    @Prop({type:String,required:false})
    name?:string
    @Prop({ type: Number, required: false })
    otp: number;
  
    @Prop({ type: String, required: false })
    email: string;
  
    @Prop({ type: Date, required: false })
    otp_expires_at: Date;
  
    @Prop({ type: Date, required: false })
    last_login: Date;
  
    @Prop({ type: String, required: false })
    password?: string;
  
    @Prop({ type: Boolean, default: false })
    is_deleted?: boolean;
  
    @Prop({ type: Number, default: 0 })
    no_of_tries: number;
  
    @Prop({type:String,enum:['male','female','others'],required:false, default:null})
     gender?:string
  
     @Prop({ type: Date, required: false ,default:null})
     date_of_birth?: Date;
  
    @Prop({
      type: [{ name:String,phone:Number,title:String , address:String ,address_detail:String,location_id:String,landmark:String, geo_location:{lat:String,lng:String} }],
      required: false,
    })
    addresses:{name:string,phone:number,title:string,address:string,address_detail:string,landmark:string,location_id:string,geo_location:{lat:string,lng:string}}
  
    @Prop({type:{lat:String,lng:String},required:false})
    geo_location?:{lat:string,lng:string}
    
    @Prop({type:String,default:null})
    profile_pic?:string
  
    createdAt: Date;
  
    updatedAt: Date;
}
export const VendorSchema = SchemaFactory.createForClass(Vendor);
