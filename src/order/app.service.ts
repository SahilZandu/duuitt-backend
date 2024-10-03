import { Injectable } from "@nestjs/common";
import {AppSchema} from "./schema/app.schema"
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
@Injectable()
export class AppReviewService{
    constructor(
        @InjectModel('App') private readonly App:Model<AppSchema>,
      ) {}

    async feedback(body,user_id,type){
        body.user_id=user_id;
            body.type=type;

         let data=await this.App.findOne({"user_id":user_id,"type":type}).exec() 
         console.log(data); 
         if(!data){
           return  await this.App.create({...body})
         }
         else{
            return "ALREADY_EXIST";
         }
    }
}