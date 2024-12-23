
import {IsOptional, IsNotEmpty,IsEnum } from "class-validator";
export class CreateVendorRequestDto {
    
    
  // @IsNotEmpty()
  // reference_id: any;

  @IsOptional()
  vendor_id?:any;


  @IsNotEmpty()
  restaurant_id: any;

  @IsEnum(['profile_update','fssai_detail', 'bank_detail','gstn_detail','pan_detail'])
  @IsNotEmpty()
  type: string;

  @IsEnum(['pending', 'approved', 'declined'])
  @IsNotEmpty()
  status: string='pending'

}
