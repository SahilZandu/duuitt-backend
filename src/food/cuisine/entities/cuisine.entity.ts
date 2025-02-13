import {Document} from "mongoose"
import {Prop, Schema , SchemaFactory} from "@nestjs/mongoose"
@Schema({collection:"cuisine", timestamps:true})
export class Cuisine extends Document {

    @Prop({type:String})
    name:string

    @Prop({type:String})
    descripton:string
}

export const CuisineSchema=SchemaFactory.createForClass(Cuisine)