import { PartialType } from '@nestjs/mapped-types';
import { CreateTeamDto } from './craete-team.dto';
import { IsNotEmpty, IsOptional } from 'class-validator';

export class UpdateTeamDto  {

    @IsNotEmpty()
    team_member_id:any

    @IsOptional()
    restaurant_id: any

}
