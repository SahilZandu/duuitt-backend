import { PartialType } from '@nestjs/mapped-types';
import { CreateTeamDto } from './craete-team.dto';
import { IsNotEmpty } from 'class-validator';

export class UpdateTeamDto extends PartialType(CreateTeamDto) {

    @IsNotEmpty()
    team_member_id:any

    @IsNotEmpty()
    restaurant_id: any

}
