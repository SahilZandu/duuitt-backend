import { IsOptional, IsEnum, IsNotEmpty, IsString } from 'class-validator';
export class UpdateVendorRequestDto {
  // @IsNotEmpty()
  // reference_id:any;

  @IsNotEmpty()
  vendor_id?: any;

  @IsOptional()
  restaurant_id: any;

  @IsNotEmpty()
  request_id: any;

  @IsEnum(
    [
      'profile_update',
      'bank_detail',
      'gstn_detail',
      'pan_detail',
      'fssai_detail',
      'restaurant_profile',
    ],
    {
      message:
        "Type should be profile_update', 'bank_detail', 'gstn_detail', 'pan_detail','fssai_detail','restaurant_profile'",
    },
  )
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
