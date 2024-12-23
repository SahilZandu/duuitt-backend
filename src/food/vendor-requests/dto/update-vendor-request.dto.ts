
import { IsOptional,IsEnum,IsNotEmpty } from "class-validator";
export class UpdateVendorRequestDto {


    // @IsNotEmpty()
    // reference_id:any;
  

    @IsOptional()
    vendor_id?: any;
  

    @IsNotEmpty()
    restaurant_id:any;
  
    @IsEnum(['profile_update', 'bank_update', 'gstn_update', 'menu_item_update', 'food_item_update'])
    @IsNotEmpty()
    type: string;
  
    @IsEnum(['pending', 'approved', 'declined'])
    @IsNotEmpty()
    status: string;


}
