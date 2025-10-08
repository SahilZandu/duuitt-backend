import { IsNotEmpty, IsArray, IsOptional } from 'class-validator';

export class CreateRoleDto {
  @IsNotEmpty()
  readonly name: string;

  @IsOptional()
  @IsArray()
  readonly permissions?: string[]; // array of permission IDs
}
