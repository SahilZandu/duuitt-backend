import { IsOptional, IsNotEmpty, IsEnum, IsString } from 'class-validator';
export class CreateVendorRequestDto {
  // @IsNotEmpty()
  // reference_id: any;

  @IsOptional()
  vendor_id?: any;

  @IsOptional()
  restaurant_id: any;

  @IsEnum([
    'profile_update',
    'fssai_detail',
    'bank_detail',
    'gstn_detail',
    'pan_detail',
    'restaurant_profile',
  ])
  @IsNotEmpty()
  type: string;

  @IsEnum(['pending', 'approved', 'declined'], {
    message: "Status should be in 'pending', 'approved', 'declined'",
  })
  @IsNotEmpty()
  status: string;

  @IsOptional()
  @IsString()
  reason: string;
}
