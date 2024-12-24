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
        let existed=await this.teamModel.findOne({
            $or:[{"email":createTeamDto.email},{"phone":createTeamDto.phone}]
        }).exec();
        if(existed){
            return "ALREADY_EXIST"
        }
        else{
            let data = new this.teamModel({...createTeamDto})
            return await data.save()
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
