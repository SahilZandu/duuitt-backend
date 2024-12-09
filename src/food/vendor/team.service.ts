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
    async addTeamMember(data,user){
      
    }
}
