import { IsIn, IsOptional, IsString } from 'class-validator';

export class UpdateAboutDto {
  @IsString()
  @IsIn(['vendor', 'rider', 'customer'], {
    message: 'type must be vendor, rider, or customer',
  })
  type: string;

  @IsOptional()
  @IsString()
  terms_and_conditions?: string;

  @IsOptional()
  @IsString()
  privacy_policy?: string;

  @IsOptional()
  @IsString()
  open_source_library?: string;
}
