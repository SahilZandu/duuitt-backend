import { IsOptional, IsString } from 'class-validator';

export class UpdateAboutDto {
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
