import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose'; 
import { Team } from './entities/team.schema';
import mongoose,{ Model } from 'mongoose';
@Injectable()
export class TeamService {
    
    constructor(@InjectModel(Team.name)
    private readonly teamModel:Model<Team>
){

    }
    async addTeamMember(createTeamDto,user_id){
        createTeamDto.restaurant_id=new mongoose.Types.ObjectId(createTeamDto.restaurant_id);
        createTeamDto.vendor_id=new mongoose.Types.ObjectId(user_id)
     let data =await this.teamModel.findOneAndUpdate({
        $or: [
            { phone: createTeamDto.phone },
            { email: createTeamDto.email }
        ]    
    },{
      ...createTeamDto
     },{
        new:true,upsert:true
     });
     if(data.isNew){
         return data;
     }
     else{
         return "ALREADY_EXIST"
     }
    }
    async updateTeamMember(updateTeamDto,user_id){
      updateTeamDto.restaurant_id=new mongoose.Types.ObjectId(updateTeamDto.restaurant_id)
        await this.teamModel.findOneAndUpdate({
         vendor_id:new mongoose.Types.ObjectId(user_id),
         restaurant_id:updateTeamDto.restaurant_id
      },{
         $set:{
            ...updateTeamDto
         }
      });
    }
}
