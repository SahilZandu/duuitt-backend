import { PartialType } from '@nestjs/mapped-types';
import { CreateTeamDto } from './craete-team.dto';
import { IsNotEmpty, IsOptional } from 'class-validator';

export class UpdateTeamDto extends PartialType(CreateTeamDto) {
  @IsNotEmpty()
  team_member_id: any;

  @IsOptional()
  restaurant_id: any;

  @IsOptional()
  vendor_id: any;

  @IsOptional()
  name: string;
}
